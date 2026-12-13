import { createHmac, timingSafeEqual } from "node:crypto"

const TWELVE_HOURS = 12 * 60 * 60 * 1000

export type AdminMode = "configured" | "disabled"

function configuredPasscode() {
  return process.env.ADMIN_PASSWORD || process.env.ADMIN_PASSCODE || ""
}

export function adminMode(): AdminMode {
  return configuredPasscode() ? "configured" : "disabled"
}

export function activePasscode() {
  return configuredPasscode() || null
}

function signingKey() {
  const value = activePasscode()
  if (!value) return null
  return value
}

export function passcodeMatches(input: string) {
  const expected = activePasscode()
  if (!expected) return false
  const a = createHmac("sha256", "first-love-temperament").update(input).digest()
  const b = createHmac("sha256", "first-love-temperament").update(expected).digest()
  return timingSafeEqual(a, b)
}

export function signToken(now = Date.now()) {
  const key = signingKey()
  if (!key) throw new Error("The pastor's passcode is not set.")
  const payload = Buffer.from(JSON.stringify({ exp: now + TWELVE_HOURS, v: 1 })).toString("base64url")
  const signature = createHmac("sha256", key).update(payload).digest("base64url")
  return `${payload}.${signature}`
}

export function verifyToken(token: string | undefined, now = Date.now()) {
  const key = signingKey()
  if (!token || !key) return false
  const [payload, signature] = token.split(".")
  if (!payload || !signature) return false
  const expected = createHmac("sha256", key).update(payload).digest("base64url")
  const left = Buffer.from(signature)
  const right = Buffer.from(expected)
  if (left.length !== right.length || !timingSafeEqual(left, right)) return false
  try {
    const body = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as { exp?: number }
    return typeof body.exp === "number" && body.exp > now
  } catch {
    return false
  }
}
