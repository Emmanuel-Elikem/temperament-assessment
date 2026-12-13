import pg from "pg"

import type { Participant, Result } from "../src/lib/types.ts"
import { freshParticipant, toHit, type Store } from "./store.ts"

const SCHEMA = `
create table if not exists participants (
  id text primary key,
  name text not null,
  name_key text not null,
  data jsonb not null,
  updated_at timestamptz not null default now()
);
`

function escapeLike(value: string) {
  return value.replace(/[\\%_]/g, (char) => `\\${char}`)
}

function fromRow(data: Participant): Participant {
  return data
}

export async function createPgStore(databaseUrl: string): Promise<Store> {
  const pool = new pg.Pool({ connectionString: databaseUrl, max: 5 })
  await pool.query(SCHEMA)
  await pool.query("alter table participants drop constraint if exists participants_name_key_key")

  async function one(id: string): Promise<Participant | null> {
    const result = await pool.query<{ data: Participant }>("select data from participants where id = $1", [id])
    return result.rows[0] ? fromRow(result.rows[0].data) : null
  }

  return {
    async search(query) {
      const pattern = `%${escapeLike(query.trim().toLowerCase())}%`
      const result = await pool.query<{ data: Participant }>(
        "select data from participants where name_key like $1 escape '\\' order by updated_at desc limit 8",
        [pattern],
      )
      return result.rows.map((row) => toHit(fromRow(row.data)))
    },
    async findByNameKey(key) {
      const result = await pool.query<{ data: Participant }>(
        "select data from participants where name_key = $1",
        [key],
      )
      return result.rows[0] ? fromRow(result.rows[0].data) : null
    },
    async create(name, deviceKeyHash) {
      const participant = freshParticipant(name, deviceKeyHash)
      await pool.query(
        "insert into participants (id, name, name_key, data, updated_at) values ($1, $2, $3, $4::jsonb, $5)",
        [participant.id, participant.name, participant.nameKey, JSON.stringify(participant), participant.updatedAt],
      )
      return participant
    },
    async get(id) {
      return one(id)
    },
    async saveProgress(id, answers, timings) {
      const current = await one(id)
      if (!current) return null
      if (current.status === "complete") return current
      const next: Participant = {
        ...current,
        answers: { ...current.answers, ...answers },
        timings: { ...current.timings, ...timings },
        updatedAt: new Date().toISOString(),
      }
      await pool.query("update participants set data = $2::jsonb, updated_at = $3 where id = $1", [
        id,
        JSON.stringify(next),
        next.updatedAt,
      ])
      return next
    },
    async complete(id, result: Result) {
      const current = await one(id)
      if (!current) return null
      if (current.status === "complete" && current.result) return current
      const now = new Date().toISOString()
      const next: Participant = { ...current, status: "complete", result, updatedAt: now, completedAt: now }
      await pool.query("update participants set data = $2::jsonb, updated_at = $3 where id = $1", [
        id,
        JSON.stringify(next),
        now,
      ])
      return next
    },
    async list() {
      const result = await pool.query<{ data: Participant }>(
        "select data from participants order by updated_at desc limit 1000",
      )
      return result.rows.map((row) => fromRow(row.data))
    },
    async remove(id) {
      const result = await pool.query("delete from participants where id = $1", [id])
      return (result.rowCount ?? 0) > 0
    },
  }
}
