export function nameKey(name: string) {
  return name.trim().replace(/\s+/g, " ").toLowerCase()
}

export function displayName(name: string) {
  return name.trim().replace(/\s+/g, " ")
}

const NAME_PATTERN = /^[\p{L}][\p{L}\s.'’-]{1,79}$/u
const NAME_PART_PATTERN = /^[\p{L}][\p{L}\s.'’-]{0,39}$/u

export function isValidName(name: string) {
  return NAME_PATTERN.test(displayName(name))
}

export function isValidNamePart(part: string) {
  return NAME_PART_PATTERN.test(displayName(part))
}

export function combineName(firstName: string, lastName: string) {
  return displayName(`${displayName(firstName)} ${displayName(lastName)}`)
}
