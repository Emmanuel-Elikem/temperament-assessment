import type { Answer, ParticipantStatus, Result } from "./types.ts"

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

function deviceHeaders(deviceKey: string) {
  return { "Content-Type": "application/json", "X-Device-Key": deviceKey }
}

export async function startTest(firstName: string, lastName: string) {
  const response = await fetch("/api/participants", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ firstName, lastName, name: `${firstName.trim()} ${lastName.trim()}`.trim() }),
  })
  return read<{ participant: PublicParticipant; deviceKey: string; created: boolean }>(response)
}

export async function loadTest(id: string, deviceKey: string) {
  const response = await fetch(`/api/participants/${id}`, { headers: { "X-Device-Key": deviceKey } })
  return read<{ participant: PublicParticipant }>(response)
}

export async function saveAnswers(
  id: string,
  deviceKey: string,
  answers: Record<string, Answer>,
  timings: Record<string, number>,
) {
  const response = await fetch(`/api/participants/${id}/answers`, {
    method: "PATCH",
    headers: deviceHeaders(deviceKey),
    body: JSON.stringify({ answers, timings }),
  })
  return read<{ participant: PublicParticipant; locked: boolean }>(response)
}

export async function finishTest(id: string, deviceKey: string) {
  const response = await fetch(`/api/participants/${id}/complete`, {
    method: "POST",
    headers: deviceHeaders(deviceKey),
    body: "{}",
  })
  return read<{ participant: PublicParticipant }>(response)
}

export async function adminStatus() {
  const response = await fetch("/api/admin/status")
  return read<{
    mode: "configured" | "disabled"
    enabled: boolean
    passcodeEnabled?: boolean
    googleAuth?: boolean
  }>(response)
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
