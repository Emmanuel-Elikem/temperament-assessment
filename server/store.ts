import { QUESTION_COUNT } from "../src/data/questions.ts"
import { nameKey } from "../src/lib/names.ts"
import type { Answer, Participant, Result, SearchHit } from "../src/lib/types.ts"

export type Store = {
  search(query: string): Promise<SearchHit[]>
  findByNameKey(key: string): Promise<Participant | null>
  create(name: string, deviceKeyHash: string): Promise<Participant>
  get(id: string): Promise<Participant | null>
  saveProgress(
    id: string,
    answers: Record<string, Answer>,
    timings: Record<string, number>,
  ): Promise<Participant | null>
  complete(id: string, result: Result): Promise<Participant | null>
  list(): Promise<Participant[]>
  remove(id: string): Promise<boolean>
}

export function freshParticipant(name: string, deviceKeyHash: string): Participant {
  const now = new Date().toISOString()
  return {
    id: crypto.randomUUID(),
    name: name.trim().replace(/\s+/g, " "),
    nameKey: nameKey(name),
    deviceKeyHash,
    answers: {},
    timings: {},
    status: "in_progress",
    result: null,
    createdAt: now,
    updatedAt: now,
    completedAt: null,
  }
}

export function toHit(participant: Participant): SearchHit {
  return {
    id: participant.id,
    name: participant.name,
    status: participant.status,
    answered: Object.keys(participant.answers).length,
    total: QUESTION_COUNT,
  }
}

export function matchesQuery(participant: Participant, query: string) {
  return participant.nameKey.includes(nameKey(query))
}
