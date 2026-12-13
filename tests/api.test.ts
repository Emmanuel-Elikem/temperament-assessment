import { randomBytes } from "node:crypto"
import { mkdtemp, rm } from "node:fs/promises"
import os from "node:os"
import path from "node:path"

import request from "supertest"
import { afterAll, beforeAll, describe, expect, it } from "vitest"

import { QUESTIONS } from "../src/data/questions.ts"
import type { Answer } from "../src/lib/types.ts"
import { createApp } from "../server.ts"
import { createJsonStore } from "../server/jsonStore.ts"

const pastorPasscode = randomBytes(18).toString("base64url")

const headers = {
  Origin: "http://127.0.0.1:4317",
  "Sec-Fetch-Site": "same-origin",
}

function allAnswers(): Record<string, Answer> {
  const answers: Record<string, Answer> = {}
  const timings: Record<string, number> = {}
  for (const question of QUESTIONS) {
    timings[question.id] = 4000
    if (question.choices) {
      const choice = question.choices.find((item) => item.temperament === "melancholic") ?? question.choices[0]
      answers[question.id] = { kind: "choice", choiceId: choice.id }
    } else if (question.type === "tap") {
      const mine = question.temperament === "melancholic"
      answers[question.id] = { kind: "tap", value: mine ? (question.reverse ? 0 : 3) : question.reverse ? 3 : 0 }
    } else if (question.type === "scale") {
      answers[question.id] = { kind: "slider", value: question.temperament === "melancholic" ? 100 : 0 }
    } else {
      const left = question.leftTemperaments ?? []
      answers[question.id] = { kind: "slider", value: left.some((item) => item === "melancholic") ? 0 : 100 }
    }
  }
  return answers
}

describe("participant and admin API", () => {
  let dir = ""
  let app: ReturnType<typeof createApp>

  beforeAll(async () => {
    dir = await mkdtemp(path.join(os.tmpdir(), "flc-"))
    delete process.env.ADMIN_PASSCODE
    delete process.env.DATABASE_URL
    process.env.ADMIN_PASSWORD = pastorPasscode
    process.env.NODE_ENV = "test"
    app = createApp(createJsonStore(path.join(dir, "db.json")))
  })

  afterAll(async () => {
    await rm(dir, { recursive: true, force: true })
  })

  it("blocks a write that has no origin", async () => {
    const response = await request(app).post("/api/participants").send({ name: "Ama Mensah" })
    expect(response.status).toBe(403)
  })

  it("starts, resumes by name, saves, finishes, and shows up for the pastor", async () => {
    const created = await request(app).post("/api/participants").set(headers).send({ name: "Ama  Mensah" })
    expect(created.status).toBe(201)
    const id = created.body.participant.id as string
    const deviceKey = created.body.deviceKey as string
    expect(deviceKey.length).toBeGreaterThan(20)
    expect(created.body.participant.deviceKeyHash).toBeUndefined()
    const device = { ...headers, "X-Device-Key": deviceKey }

    const again = await request(app).post("/api/participants").set(headers).send({ name: "ama mensah" })
    expect(again.status).toBe(201)
    expect(again.body.participant.id).not.toBe(id)

    const hidden = await request(app).get(`/api/participants/${id}`)
    expect(hidden.status).toBe(404)
    const otherPhone = await request(app).get(`/api/participants/${id}`).set("X-Device-Key", again.body.deviceKey as string)
    expect(otherPhone.status).toBe(404)

    const early = await request(app).post(`/api/participants/${id}/complete`).set(device).send({})
    expect(early.status).toBe(400)

    const answers = allAnswers()
    const firstId = QUESTIONS[0].id
    const saved = await request(app)
      .patch(`/api/participants/${id}/answers`)
      .set(device)
      .send({ answers: { [firstId]: answers[firstId] }, timings: { [firstId]: 3200 } })
    expect(saved.status).toBe(200)
    expect(saved.body.participant.answers[firstId]).toEqual(answers[firstId])

    const rest = { ...answers }
    delete rest[firstId]
    const full = await request(app)
      .patch(`/api/participants/${id}/answers`)
      .set(device)
      .send({ answers: rest, timings: Object.fromEntries(QUESTIONS.map((question) => [question.id, 3500])) })
    expect(full.status).toBe(200)

    const done = await request(app).post(`/api/participants/${id}/complete`).set(device).send({})
    expect(done.status).toBe(200)
    expect(done.body.participant.result.primary).toBe("melancholic")
    expect(done.body.participant.status).toBe("complete")

    const badLogin = await request(app).post("/api/admin/login").set(headers).send({ passcode: "nope" })
    expect(badLogin.status).toBe(401)

    const login = await request(app).post("/api/admin/login").set(headers).send({ passcode: pastorPasscode })
    expect(login.status).toBe(200)
    const token = login.body.token as string

    const locked = await request(app).get("/api/admin/participants")
    expect(locked.status).toBe(401)

    const list = await request(app).get("/api/admin/participants").set("Authorization", `Bearer ${token}`)
    expect(list.body.participants).toHaveLength(2)
    const finished = list.body.participants.find((person: { id: string }) => person.id === id)
    expect(finished.name).toBe("Ama Mensah")
    expect(finished.result.primary).toBe("melancholic")
    expect(finished.deviceKeyHash).toBeUndefined()
    expect(finished.answers).toBeUndefined()

    const csv = await request(app).get("/api/admin/export.csv").set("Authorization", `Bearer ${token}`)
    expect(csv.status).toBe(200)
    expect(csv.text).toContain("Ama Mensah")
    expect(csv.text).toContain("melancholic")

    const removed = await request(app).delete(`/api/admin/participants/${id}`).set(headers).set("Authorization", `Bearer ${token}`)
    expect(removed.status).toBe(200)
    const after = await request(app).get(`/api/participants/${id}`)
    expect(after.status).toBe(404)
  })

  it("accepts first and last name, shows full name in admin, and validates multi-select answers", async () => {
    const missingLast = await request(app).post("/api/participants").set(headers).send({ firstName: "Kwame", lastName: "" })
    expect(missingLast.status).toBe(400)

    const created = await request(app)
      .post("/api/participants")
      .set(headers)
      .send({ firstName: "  Kwame ", lastName: " Osei-Mensah " })
    expect(created.status).toBe(201)
    expect(created.body.participant.name).toBe("Kwame Osei-Mensah")

    const id = created.body.participant.id as string
    const device = { ...headers, "X-Device-Key": created.body.deviceKey as string }

    const validMulti = await request(app)
      .patch(`/api/participants/${id}/answers`)
      .set(device)
      .send({ answers: { q2: { kind: "choices", choiceIds: ["q2s", "q2c"] } }, timings: { q2: 2800 } })
    expect(validMulti.status).toBe(200)
    expect(validMulti.body.participant.answers.q2).toEqual({ kind: "choices", choiceIds: ["q2s", "q2c"] })

    const tooMany = await request(app)
      .patch(`/api/participants/${id}/answers`)
      .set(device)
      .send({ answers: { q2: { kind: "choices", choiceIds: ["q2s", "q2c", "q2m"] } } })
    expect(tooMany.status).toBe(400)

    const singleOnly = await request(app)
      .patch(`/api/participants/${id}/answers`)
      .set(device)
      .send({ answers: { q8: { kind: "choices", choiceIds: ["q8c", "q8s"] } } })
    expect(singleOnly.status).toBe(400)
  })
})
