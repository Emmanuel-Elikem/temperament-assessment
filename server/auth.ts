import { createHmac, timingSafeEqual } from "node:crypto"

export const DEV_PASSCODE = "flc-dev"
const TWELVE_HOURS = 12 * 60 * 60 * 1000

export type AdminMode = "configured" | "dev-default" | "disabled"

function configuredPasscode() {
  return process.env.ADMIN_PASSWORD || process.env.ADMIN_PASSCODE || ""
}

export function adminMode(): AdminMode {
  if (configuredPasscode()) return "configured"
  if (process.env.NODE_ENV === "production") return "disabled"
  return "dev-default"
}

export function activePasscode() {
  const configured = configuredPasscode()
  if (configured) return configured
  if (process.env.NODE_ENV === "production") return null
  return DEV_PASSCODE
}

function secret() {
  return activePasscode() ?? "disabled"
}

export function passcodeMatches(input: string) {
  const expected = activePasscode()
  if (!expected) return false
  const a = createHmac("sha256", "flc-passcode").update(input).digest()
  const b = createHmac("sha256", "flc-passcode").update(expected).digest()
  return timingSafeEqual(a, b)
}

export function signToken(now = Date.now()) {
  const payload = Buffer.from(JSON.stringify({ exp: now + TWELVE_HOURS, v: 1 })).toString("base64url")
  const signature = createHmac("sha256", secret()).update(payload).digest("base64url")
  return `${payload}.${signature}`
}

export function verifyToken(token: string | undefined, now = Date.now()) {
  if (!token || adminMode() === "disabled") return false
  const [payload, signature] = token.split(".")
  if (!payload || !signature) return false
  const expected = createHmac("sha256", secret()).update(payload).digest("base64url")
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
