export function nameKey(name: string) {
  return name.trim().replace(/\s+/g, " ").toLowerCase()
}

export function displayName(name: string) {
  return name.trim().replace(/\s+/g, " ")
}

const NAME_PATTERN = /^[\p{L}][\p{L}\s.'’-]{1,79}$/u

export function isValidName(name: string) {
  return NAME_PATTERN.test(displayName(name))
}
