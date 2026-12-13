import type { NextFunction, Request, Response } from "express"
import express from "express"
import { z } from "zod"

import { QUESTIONS } from "../src/data/questions.ts"
import { combineName, displayName, isValidName, isValidNamePart } from "../src/lib/names.ts"
import { buildResult, isComplete } from "../src/lib/scoring.ts"
import type { Answer, Participant, Temperament } from "../src/lib/types.ts"
import { TEMPERAMENTS } from "../src/lib/types.ts"
import { isCloudSqlConfigured } from "../src/db/index.ts"
import { getOrCreateUser } from "../src/db/users.ts"
import { adminAuth } from "../src/lib/firebase-admin.ts"
import { adminMode, passcodeMatches, signToken, verifyToken } from "./auth.ts"
import { deviceKeyMatches, hashDeviceKey, newDeviceKey } from "./deviceKey.ts"
import type { Store } from "./store.ts"

const answerSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("choice"), choiceId: z.string().min(1).max(40) }),
  z.object({ kind: z.literal("choices"), choiceIds: z.array(z.string().min(1).max(40)).min(1).max(4) }),
  z.object({ kind: z.literal("tap"), value: z.union([z.literal(0), z.literal(1), z.literal(2), z.literal(3)]) }),
  z.object({ kind: z.literal("slider"), value: z.number().min(0).max(100) }),
])

const progressSchema = z.object({
  answers: z.record(z.string(), answerSchema),
  timings: z.record(z.string(), z.number().min(0).max(600_000)).optional(),
})

const loginAttempts = new Map<string, { count: number; resetAt: number }>()
const createAttempts = new Map<string, { count: number; resetAt: number }>()

function withinLimit(bucket: Map<string, { count: number; resetAt: number }>, key: string, max: number, windowMs: number) {
  const now = Date.now()
  const current = bucket.get(key)
  if (!current || current.resetAt <= now) {
    bucket.set(key, { count: 1, resetAt: now + windowMs })
    return true
  }
  if (current.count >= max) return false
  current.count += 1
  return true
}

function clientKey(req: Request) {
  return req.ip || req.socket.remoteAddress || "local"
}

export function csrf(req: Request, res: Response, next: NextFunction) {
  if (req.method === "GET" || req.method === "HEAD" || req.method === "OPTIONS") {
    next()
    return
  }
  const site = req.get("sec-fetch-site")
  if (site && site !== "same-origin" && site !== "none") {
    res.status(403).json({ error: "That request was blocked." })
    return
  }
  if (!site) {
    const origin = req.get("origin")
    if (!origin || origin === "null") {
      res.status(403).json({ error: "That request was blocked." })
      return
    }
  }
  next()
}

function bearer(req: Request) {
  const header = req.get("authorization") ?? ""
  return header.startsWith("Bearer ") ? header.slice(7) : undefined
}

const DEFAULT_ADMIN_EMAILS = ["leunammeyetten@gmail.com"]

function isAllowedAdminEmail(email: string | undefined): boolean {
  if (!email) return false
  const configured = (process.env.ADMIN_EMAILS || "")
    .split(",")
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean)
  const allowed = new Set([...DEFAULT_ADMIN_EMAILS, ...configured])
  return allowed.has(email.toLowerCase())
}

async function requireAdmin(req: Request, res: Response, next: NextFunction) {
  const token = bearer(req)
  if (!token) {
    res.status(401).json({ error: "Sign in to open the pastor's dashboard." })
    return
  }
  if (verifyToken(token)) {
    next()
    return
  }
  try {
    const decoded = await adminAuth.verifyIdToken(token)
    if (!decoded.email_verified || !isAllowedAdminEmail(decoded.email)) {
      res.status(403).json({ error: "This Google account does not have access to the pastor's dashboard." })
      return
    }
    if (isCloudSqlConfigured()) {
      await getOrCreateUser(decoded.uid, decoded.email ?? "")
    }
    next()
  } catch (error) {
    console.error("Admin token verification failed:", error)
    res.status(401).json({ error: "Sign in again to open the pastor's dashboard." })
  }
}

function publicView(participant: Participant) {
  return {
    id: participant.id,
    name: participant.name,
    status: participant.status,
    answers: participant.answers,
    timings: participant.timings,
    result: participant.result,
    updatedAt: participant.updatedAt,
    completedAt: participant.completedAt,
  }
}

function adminView(participant: Participant) {
  return {
    id: participant.id,
    name: participant.name,
    status: participant.status,
    answered: Object.keys(participant.answers).length,
    total: QUESTIONS.length,
    result: participant.result,
    createdAt: participant.createdAt,
    updatedAt: participant.updatedAt,
    completedAt: participant.completedAt,
  }
}

function knownAnswer(questionId: string, answer: Answer) {
  const question = QUESTIONS.find((item) => item.id === questionId)
  if (!question) return false
  if (question.type === "tap") return answer.kind === "tap"
  if (question.type === "scale" || question.type === "poles") return answer.kind === "slider"
  const choices = question.choices ?? []
  if (answer.kind === "choice") {
    return choices.some((choice) => choice.id === answer.choiceId)
  }
  if (answer.kind === "choices") {
    const maxSelections = question.maxSelections ?? 1
    if (maxSelections <= 1) return false
    const unique = new Set(answer.choiceIds)
    if (unique.size !== answer.choiceIds.length) return false
    if (answer.choiceIds.length < 1 || answer.choiceIds.length > maxSelections) return false
    return answer.choiceIds.every((id) => choices.some((choice) => choice.id === id))
  }
  return false
}

async function ownedParticipant(store: Store, req: Request, res: Response) {
  const participant = await store.get(String(req.params.id))
  const key = req.get("x-device-key") ?? ""
  if (!participant || !deviceKeyMatches(key, participant.deviceKeyHash)) {
    res.status(404).json({ error: "This test stays on the phone that started it." })
    return null
  }
  return participant
}

function csvCell(value: string | number) {
  const text = String(value)
  if (/[",\n]/.test(text)) return `"${text.replaceAll('"', '""')}"`
  return text
}

export function createRouter(store: Store) {
  const router = express.Router()

  router.get("/health", (_req, res) => {
    res.json({ ok: true })
  })

  router.post("/participants", async (req, res) => {
    const hasSplitName = typeof req.body?.firstName === "string" || typeof req.body?.lastName === "string"
    let name = ""
    if (hasSplitName) {
      const firstName = typeof req.body?.firstName === "string" ? displayName(req.body.firstName) : ""
      const lastName = typeof req.body?.lastName === "string" ? displayName(req.body.lastName) : ""
      if (!firstName || !isValidNamePart(firstName) || !lastName || !isValidNamePart(lastName)) {
        res.status(400).json({ error: "Enter your first and last name, using letters." })
        return
      }
      name = combineName(firstName, lastName)
    } else {
      name = typeof req.body?.name === "string" ? req.body.name : ""
    }
    if (!isValidName(name)) {
      res.status(400).json({ error: "Enter your first and last name, using letters." })
      return
    }
    if (!withinLimit(createAttempts, clientKey(req), 40, 10 * 60 * 1000)) {
      res.status(429).json({ error: "Too many new names just now. Wait a few minutes and try again." })
      return
    }
    const deviceKey = newDeviceKey()
    const created = await store.create(name, hashDeviceKey(deviceKey))
    res.status(201).json({ participant: publicView(created), deviceKey, created: true })
  })

  router.get("/participants/:id", async (req, res) => {
    const participant = await ownedParticipant(store, req, res)
    if (!participant) return
    res.json({ participant: publicView(participant) })
  })

  router.patch("/participants/:id/answers", async (req, res) => {
    const owner = await ownedParticipant(store, req, res)
    if (!owner) return
    const parsed = progressSchema.safeParse(req.body)
    if (!parsed.success) {
      res.status(400).json({ error: "Those answers could not be saved." })
      return
    }
    const answers: Record<string, Answer> = {}
    for (const [questionId, answer] of Object.entries(parsed.data.answers)) {
      if (!knownAnswer(questionId, answer)) {
        res.status(400).json({ error: "One of those answers does not match a question." })
        return
      }
      answers[questionId] = answer
    }
    if (Object.keys(answers).length > QUESTIONS.length) {
      res.status(400).json({ error: "That is more than the test." })
      return
    }
    const timings: Record<string, number> = {}
    for (const [questionId, ms] of Object.entries(parsed.data.timings ?? {})) {
      if (QUESTIONS.some((question) => question.id === questionId)) timings[questionId] = ms
    }
    const saved = await store.saveProgress(String(req.params.id), answers, timings)
    if (!saved) {
      res.status(404).json({ error: "We could not find that test." })
      return
    }
    res.json({ participant: publicView(saved), locked: saved.status === "complete" })
  })

  router.post("/participants/:id/complete", async (req, res) => {
    const participant = await ownedParticipant(store, req, res)
    if (!participant) return
    if (participant.status === "complete" && participant.result) {
      res.json({ participant: publicView(participant) })
      return
    }
    if (!isComplete(participant.answers)) {
      res.status(400).json({ error: "Answer every question before you finish." })
      return
    }
    const result = buildResult(participant.answers, participant.timings)
    const saved = await store.complete(participant.id, result)
    if (!saved) {
      res.status(404).json({ error: "We could not find that test." })
      return
    }
    res.json({ participant: publicView(saved) })
  })

  router.get("/admin/status", (_req, res) => {
    const mode = adminMode()
    res.json({
      mode,
      enabled: true,
      passcodeEnabled: mode !== "disabled",
      googleAuth: true,
    })
  })

  router.post("/admin/login", (req, res) => {
    if (adminMode() === "disabled") {
      res.status(503).json({ error: "The pastor's dashboard is not set up yet." })
      return
    }
    const now = Date.now()
    const key = clientKey(req)
    const attempt = loginAttempts.get(key)
    if (attempt && attempt.resetAt > now && attempt.count >= 8) {
      res.status(429).json({ error: "Too many tries. Wait a few minutes." })
      return
    }
    const passcode = typeof req.body?.passcode === "string" ? req.body.passcode : ""
    if (!passcodeMatches(passcode)) {
      const current = attempt && attempt.resetAt > now ? attempt : { count: 0, resetAt: now + 10 * 60 * 1000 }
      loginAttempts.set(key, { count: current.count + 1, resetAt: current.resetAt })
      res.status(401).json({ error: "That passcode is not right." })
      return
    }
    loginAttempts.delete(key)
    res.json({ token: signToken() })
  })

  router.get("/admin/participants", requireAdmin, async (_req, res) => {
    const people = await store.list()
    res.json({ participants: people.map(adminView) })
  })

  router.delete("/admin/participants/:id", requireAdmin, async (req, res) => {
    const removed = await store.remove(String(req.params.id))
    if (!removed) {
      res.status(404).json({ error: "That person is already gone." })
      return
    }
    res.json({ ok: true })
  })

  router.get("/admin/export.csv", requireAdmin, async (_req, res) => {
    const people = await store.list()
    const header = [
      "Name",
      "Status",
      "Primary",
      "Secondary",
      "Strong",
      ...TEMPERAMENTS.map((temperament) => `${temperament} percent`),
      "Answer quality",
      "Started",
      "Completed",
    ]
    const lines = [header.join(",")]
    for (const person of people) {
      const result = person.result
      const percents = TEMPERAMENTS.map((temperament) =>
        result ? Math.round(result.percent[temperament as Temperament]) : "",
      )
      lines.push(
        [
          csvCell(person.name),
          person.status,
          result?.primary ?? "",
          result?.secondary ?? "",
          result ? (result.strong ? "yes" : "no") : "",
          ...percents,
          result?.quality ?? "",
          person.createdAt,
          person.completedAt ?? "",
        ].join(","),
      )
    }
    res.setHeader("Content-Type", "text/csv; charset=utf-8")
    res.setHeader("Content-Disposition", "attachment; filename=first-love-temperaments.csv")
    res.send(lines.join("\n"))
  })

  router.use((error: unknown, _req: Request, res: Response, next: NextFunction) => {
    console.error(error)
    if (res.headersSent) {
      next(error)
      return
    }
    res.status(500).json({ error: "Something went wrong. Try again." })
  })

  return router
}
