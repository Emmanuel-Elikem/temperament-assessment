import { createHash, randomBytes, timingSafeEqual } from "node:crypto"

export function newDeviceKey() {
  return randomBytes(32).toString("base64url")
}

export function hashDeviceKey(key: string) {
  return createHash("sha256").update(key).digest("base64url")
}

export function deviceKeyMatches(key: string, hash: string) {
  if (!key || !hash) return false
  const left = Buffer.from(hashDeviceKey(key))
  const right = Buffer.from(hash)
  return left.length === right.length && timingSafeEqual(left, right)
}
