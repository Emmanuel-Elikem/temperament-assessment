import { mkdir, readFile, rename, writeFile } from "node:fs/promises"
import path from "node:path"

import type { Answer, Participant, Result } from "../src/lib/types.ts"
import { freshParticipant, matchesQuery, toHit, type Store } from "./store.ts"

export function createJsonStore(filePath: string): Store {
  let chain: Promise<unknown> = Promise.resolve()
  let cache: Participant[] | null = null

  function run<T>(task: () => Promise<T>): Promise<T> {
    const next = chain.then(task, task)
    chain = next.then(
      () => undefined,
      () => undefined,
    )
    return next
  }

  async function load(): Promise<Participant[]> {
    if (cache) return cache
    try {
      const text = await readFile(filePath, "utf8")
      const parsed = JSON.parse(text) as { participants?: Participant[] }
      cache = Array.isArray(parsed.participants) ? parsed.participants : []
    } catch {
      cache = []
    }
    return cache
  }

  async function persist(participants: Participant[]) {
    cache = participants
    await mkdir(path.dirname(filePath), { recursive: true })
    const temp = `${filePath}.tmp`
    await writeFile(temp, JSON.stringify({ participants }, null, 2))
    await rename(temp, filePath)
  }

  return {
    search(query) {
      return run(async () => {
        const people = await load()
        return people
          .filter((person) => matchesQuery(person, query))
          .slice(0, 8)
          .map(toHit)
      })
    },
    findByNameKey(key) {
      return run(async () => (await load()).find((person) => person.nameKey === key) ?? null)
    },
    create(name, deviceKeyHash) {
      return run(async () => {
        const people = await load()
        const participant = freshParticipant(name, deviceKeyHash)
        people.push(participant)
        await persist(people)
        return participant
      })
    },
    get(id) {
      return run(async () => (await load()).find((person) => person.id === id) ?? null)
    },
    saveProgress(id, answers, timings) {
      return run(async () => {
        const people = await load()
        const index = people.findIndex((person) => person.id === id)
        if (index < 0) return null
        const current = people[index]
        if (current.status === "complete") return current
        const next: Participant = {
          ...current,
          answers: { ...current.answers, ...answers },
          timings: { ...current.timings, ...timings },
          updatedAt: new Date().toISOString(),
        }
        people[index] = next
        await persist(people)
        return next
      })
    },
    complete(id, result) {
      return run(async () => finish(await load(), id, result, persist))
    },
    list() {
      return run(async () =>
        [...(await load())].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 1000),
      )
    },
    remove(id) {
      return run(async () => {
        const people = await load()
        const next = people.filter((person) => person.id !== id)
        if (next.length === people.length) return false
        await persist(next)
        return true
      })
    },
  }
}

async function finish(
  people: Participant[],
  id: string,
  result: Result,
  persist: (people: Participant[]) => Promise<void>,
) {
  const index = people.findIndex((person) => person.id === id)
  if (index < 0) return null
  const current = people[index]
  if (current.status === "complete" && current.result) return current
  const now = new Date().toISOString()
  const next: Participant = {
    ...current,
    status: "complete",
    result,
    updatedAt: now,
    completedAt: now,
  }
  people[index] = next
  await persist(people)
  return next
}

export type { Answer }
