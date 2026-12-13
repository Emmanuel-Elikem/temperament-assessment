import { mkdtemp, rm, writeFile } from "node:fs/promises"
import os from "node:os"
import path from "node:path"

import { afterAll, beforeAll, describe, expect, it } from "vitest"

import { createFirestoreStore } from "../server/firestoreStore.ts"

const emulator = process.env.FIRESTORE_EMULATOR_HOST

describe.skipIf(!emulator)("firestore store", () => {
  let dir = ""

  beforeAll(async () => {
    dir = await mkdtemp(path.join(os.tmpdir(), "flc-fire-"))
    const config = path.join(dir, "firebase-applet-config.json")
    await writeFile(config, JSON.stringify({ projectId: "demo-flc", firestoreDatabaseId: "(default)" }))
    process.env.FIREBASE_APPLET_CONFIG = config
  })

  afterAll(async () => {
    delete process.env.FIREBASE_APPLET_CONFIG
    await rm(dir, { recursive: true, force: true })
  })

  it("saves a leader and finds them by name", async () => {
    const store = await createFirestoreStore()
    const created = await store.create("Adwoa Quaye", "hash-for-this-phone")
    const found = await store.findByNameKey("adwoa quaye")
    expect(found?.id).toBe(created.id)
    const saved = await store.saveProgress(created.id, { q1: { kind: "choice", choiceId: "q1p" } }, { q1: 2400 })
    expect(saved?.answers.q1).toEqual({ kind: "choice", choiceId: "q1p" })
    const hits = await store.search("adw")
    expect(hits[0]?.name).toBe("Adwoa Quaye")
    expect(hits[0]?.answered).toBe(1)
    expect(await store.remove(created.id)).toBe(true)
  })
})
