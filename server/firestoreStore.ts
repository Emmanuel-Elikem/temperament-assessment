import { existsSync, readFileSync } from "node:fs"

import type { Answer, Participant, Result } from "../src/lib/types.ts"
import { freshParticipant, matchesQuery, toHit, type Store } from "./store.ts"

type AppletConfig = {
  projectId?: string
  firestoreDatabaseId?: string
}

const COLLECTION = "participants"

export function firebaseConfigPath() {
  return process.env.FIREBASE_APPLET_CONFIG || "firebase-applet-config.json"
}

export function firestoreConfigured() {
  return existsSync(firebaseConfigPath())
}

export async function createFirestoreStore(): Promise<Store> {
  const { applicationDefault, getApp, getApps, initializeApp } = await import("firebase-admin/app")
  const { getFirestore } = await import("firebase-admin/firestore")
  const raw = JSON.parse(readFileSync(firebaseConfigPath(), "utf8")) as AppletConfig
  const projectId = raw.projectId || "demo-flc"
  const app = getApps().length
    ? getApp()
    : initializeApp(
        process.env.FIRESTORE_EMULATOR_HOST
          ? { projectId }
          : { credential: applicationDefault(), projectId },
      )
  const databaseId = raw.firestoreDatabaseId
  const db = databaseId && databaseId !== "(default)" ? getFirestore(app, databaseId) : getFirestore(app)
  const collection = db.collection(COLLECTION)

  function decode(id: string, data: FirebaseFirestore.DocumentData | undefined): Participant | null {
    if (!data) return null
    return { ...(data as Participant), id }
  }

  return {
    async search(query) {
      const snap = await collection.limit(400).get()
      return snap.docs
        .map((doc) => decode(doc.id, doc.data()))
        .filter((person): person is Participant => person !== null && matchesQuery(person, query))
        .slice(0, 8)
        .map(toHit)
    },
    async findByNameKey(key) {
      const snap = await collection.where("nameKey", "==", key).limit(1).get()
      const doc = snap.docs[0]
      return doc ? decode(doc.id, doc.data()) : null
    },
    async create(name, deviceKeyHash) {
      const participant = freshParticipant(name, deviceKeyHash)
      await collection.doc(participant.id).set(participant)
      return participant
    },
    async get(id) {
      const doc = await collection.doc(id).get()
      return doc.exists ? decode(doc.id, doc.data()) : null
    },
    async saveProgress(id, answers, timings) {
      const ref = collection.doc(id)
      const doc = await ref.get()
      const current = decode(doc.id, doc.data())
      if (!current) return null
      if (current.status === "complete") return current
      const next: Participant = {
        ...current,
        answers: { ...current.answers, ...answers },
        timings: { ...current.timings, ...timings },
        updatedAt: new Date().toISOString(),
      }
      await ref.set(next)
      return next
    },
    async complete(id, result) {
      const ref = collection.doc(id)
      const doc = await ref.get()
      const current = decode(doc.id, doc.data())
      if (!current) return null
      if (current.status === "complete" && current.result) return current
      const now = new Date().toISOString()
      const next: Participant = { ...current, status: "complete", result, updatedAt: now, completedAt: now }
      await ref.set(next)
      return next
    },
    async list() {
      const snap = await collection.orderBy("updatedAt", "desc").limit(1000).get()
      return snap.docs
        .map((doc) => decode(doc.id, doc.data()))
        .filter((person): person is Participant => person !== null)
    },
    async remove(id) {
      const ref = collection.doc(id)
      const doc = await ref.get()
      if (!doc.exists) return false
      await ref.delete()
      return true
    },
  }
}

export type { Answer, Result }
