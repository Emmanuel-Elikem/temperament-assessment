function hash(seed: string) {
  let value = 2166136261
  for (const char of seed) value = Math.imul(value ^ char.charCodeAt(0), 16777619)
  return value >>> 0
}

export function shuffle<T>(items: T[], seed: string) {
  const next = [...items]
  let state = hash(seed)
  for (let index = next.length - 1; index > 0; index -= 1) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    const swap = state % (index + 1)
    const current = next[index]
    next[index] = next[swap]
    next[swap] = current
  }
  return next
}
