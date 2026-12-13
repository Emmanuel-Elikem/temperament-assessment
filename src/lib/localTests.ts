import type { ParticipantStatus } from "./types.ts"

const STORAGE_KEY = "flc-on-this-phone"

export type LocalTest = {
  id: string
  name: string
  deviceKey: string
  status: ParticipantStatus
  answered: number
  total: number
}

function readAll(): LocalTest[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as LocalTest[]
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function writeAll(tests: LocalTest[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tests))
}

export function listLocalTests() {
  return readAll()
}

export function localTest(id: string) {
  return readAll().find((test) => test.id === id) ?? null
}

export function rememberTest(test: LocalTest) {
  const rest = readAll().filter((item) => item.id !== test.id)
  writeAll([test, ...rest].slice(0, 30))
}

export function matchLocalTests(query: string) {
  const needle = query.trim().toLowerCase()
  if (needle.length < 2) return []
  return readAll().filter((test) => test.name.toLowerCase().includes(needle)).slice(0, 8)
}
