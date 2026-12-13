import { desc, eq, like } from "drizzle-orm"

import type { Participant, Result } from "../lib/types.ts"
import { freshParticipant, toHit, type Store } from "../../server/store.ts"
import { db } from "./index.ts"
import { participants } from "./schema.ts"

function escapeLike(value: string) {
  return value.replace(/[\\%_]/g, (char) => `\\${char}`)
}

function wrapDbError(operation: string, error: unknown): never {
  console.error(`Cloud SQL ${operation} failed:`, error)
  throw new Error("Database query failed. Please try again later.", { cause: error })
}

export function createCloudSqlStore(): Store {
  async function findOne(id: string): Promise<Participant | null> {
    try {
      const rows = await db
        .select({ data: participants.data })
        .from(participants)
        .where(eq(participants.id, id))
        .limit(1)
      return rows[0]?.data ?? null
    } catch (error) {
      wrapDbError("get", error)
    }
  }

  return {
    async search(query) {
      try {
        const pattern = `%${escapeLike(query.trim().toLowerCase())}%`
        const rows = await db
          .select({ data: participants.data })
          .from(participants)
          .where(like(participants.nameKey, pattern))
          .orderBy(desc(participants.updatedAt))
          .limit(8)
        return rows.map((row) => toHit(row.data))
      } catch (error) {
        wrapDbError("search", error)
      }
    },

    async findByNameKey(key) {
      try {
        const rows = await db
          .select({ data: participants.data })
          .from(participants)
          .where(eq(participants.nameKey, key))
          .limit(1)
        return rows[0]?.data ?? null
      } catch (error) {
        wrapDbError("findByNameKey", error)
      }
    },

    async create(name, deviceKeyHash) {
      try {
        const participant = freshParticipant(name, deviceKeyHash)
        await db.insert(participants).values({
          id: participant.id,
          name: participant.name,
          nameKey: participant.nameKey,
          data: participant,
          updatedAt: new Date(participant.updatedAt),
        })
        return participant
      } catch (error) {
        wrapDbError("create", error)
      }
    },

    async get(id) {
      return findOne(id)
    },

    async saveProgress(id, answers, timings) {
      const current = await findOne(id)
      if (!current) return null
      if (current.status === "complete") return current
      const now = new Date().toISOString()
      const next: Participant = {
        ...current,
        answers: { ...current.answers, ...answers },
        timings: { ...current.timings, ...timings },
        updatedAt: now,
      }
      try {
        await db
          .update(participants)
          .set({ data: next, updatedAt: new Date(now) })
          .where(eq(participants.id, id))
        return next
      } catch (error) {
        wrapDbError("saveProgress", error)
      }
    },

    async complete(id, result: Result) {
      const current = await findOne(id)
      if (!current) return null
      if (current.status === "complete" && current.result) return current
      const now = new Date().toISOString()
      const next: Participant = {
        ...current,
        status: "complete",
        result,
        updatedAt: now,
        completedAt: now,
      }
      try {
        await db
          .update(participants)
          .set({ data: next, updatedAt: new Date(now) })
          .where(eq(participants.id, id))
        return next
      } catch (error) {
        wrapDbError("complete", error)
      }
    },

    async list() {
      try {
        const rows = await db
          .select({ data: participants.data })
          .from(participants)
          .orderBy(desc(participants.updatedAt))
          .limit(1000)
        return rows.map((row) => row.data)
      } catch (error) {
        wrapDbError("list", error)
      }
    },

    async remove(id) {
      try {
        const deleted = await db
          .delete(participants)
          .where(eq(participants.id, id))
          .returning({ id: participants.id })
        return deleted.length > 0
      } catch (error) {
        wrapDbError("remove", error)
      }
    },
  }
}
