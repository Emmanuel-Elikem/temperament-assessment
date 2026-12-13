import type { Answer, ParticipantStatus, Result, SearchHit } from "./types.ts"

export type PublicParticipant = {
  id: string
  name: string
  status: ParticipantStatus
  answers: Record<string, Answer>
  timings: Record<string, number>
  result: Result | null
  updatedAt: string
  completedAt: string | null
}

export type AdminRow = {
  id: string
  name: string
  status: ParticipantStatus
  answered: number
  total: number
  result: Result | null
  createdAt: string
  updatedAt: string
  completedAt: string | null
}

async function read<T>(response: Response): Promise<T> {
  const body = (await response.json().catch(() => ({}))) as { error?: string }
  if (!response.ok) throw new Error(body.error || "Something went wrong. Try again.")
  return body as T
}

export async function searchNames(query: string) {
  const response = await fetch(`/api/participants/search?q=${encodeURIComponent(query)}`)
  return read<{ matches: SearchHit[] }>(response)
}

export async function startTest(name: string) {
  const response = await fetch("/api/participants", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name }),
  })
  return read<{ participant: PublicParticipant; created: boolean }>(response)
}

export async function loadTest(id: string) {
  const response = await fetch(`/api/participants/${id}`)
  return read<{ participant: PublicParticipant }>(response)
}

export async function saveAnswers(
  id: string,
  answers: Record<string, Answer>,
  timings: Record<string, number>,
) {
  const response = await fetch(`/api/participants/${id}/answers`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ answers, timings }),
  })
  return read<{ participant: PublicParticipant; locked: boolean }>(response)
}

export async function finishTest(id: string) {
  const response = await fetch(`/api/participants/${id}/complete`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: "{}",
  })
  return read<{ participant: PublicParticipant }>(response)
}

export async function adminStatus() {
  const response = await fetch("/api/admin/status")
  return read<{ mode: "configured" | "dev-default" | "disabled"; enabled: boolean; devPasscode: string | null }>(response)
}

export async function adminLogin(passcode: string) {
  const response = await fetch("/api/admin/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ passcode }),
  })
  return read<{ token: string }>(response)
}

function authHeaders(token: string) {
  return { Authorization: `Bearer ${token}` }
}

export async function adminList(token: string) {
  const response = await fetch("/api/admin/participants", { headers: authHeaders(token) })
  return read<{ participants: AdminRow[] }>(response)
}

export async function adminDelete(token: string, id: string) {
  const response = await fetch(`/api/admin/participants/${id}`, {
    method: "DELETE",
    headers: authHeaders(token),
  })
  return read<{ ok: boolean }>(response)
}

export async function adminExport(token: string) {
  const response = await fetch("/api/admin/export.csv", { headers: authHeaders(token) })
  if (!response.ok) {
    const body = (await response.json().catch(() => ({}))) as { error?: string }
    throw new Error(body.error || "The spreadsheet could not be downloaded.")
  }
  return response.blob()
}
