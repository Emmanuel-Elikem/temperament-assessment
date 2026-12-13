import { QUESTIONS, QUESTION_COUNT } from "../data/questions.ts"
import type { Answer, Quality, Question, Result, Scores, Temperament } from "./types.ts"
import { TEMPERAMENTS } from "./types.ts"

export function emptyScores(): Scores {
  return { sanguine: 0, choleric: 0, melancholic: 0, phlegmatic: 0 }
}

function add(target: Scores, key: Temperament, amount: number) {
  target[key] += amount
}

function poles(question: Question) {
  return {
    left: question.leftTemperaments ?? [],
    right: question.rightTemperaments ?? [],
  }
}

export function contribution(question: Question, answer: Answer): { earned: Scores; max: Scores } {
  const earned = emptyScores()
  const max = emptyScores()

  if (question.type === "scenario" || question.type === "word" || question.type === "picture") {
    for (const choice of question.choices ?? []) add(max, choice.temperament, 1)
    if (answer.kind === "choice") {
      const choice = question.choices?.find((item) => item.id === answer.choiceId)
      if (choice) add(earned, choice.temperament, 1)
    } else if (answer.kind === "choices") {
      const limit = question.maxSelections ?? 1
      const uniqueIds = [...new Set(answer.choiceIds)].slice(0, limit)
      for (const choiceId of uniqueIds) {
        const choice = question.choices?.find((item) => item.id === choiceId)
        if (choice) add(earned, choice.temperament, 1)
      }
    }
    return { earned, max }
  }

  if (question.type === "tap") {
    const temperament = question.temperament
    if (!temperament) return { earned, max }
    add(max, temperament, 3)
    if (answer.kind === "tap") {
      const points = question.reverse ? 3 - answer.value : answer.value
      add(earned, temperament, points)
    }
    return { earned, max }
  }

  if (question.type === "scale") {
    const temperament = question.temperament
    if (!temperament) return { earned, max }
    add(max, temperament, 3)
    if (answer.kind === "slider") {
      const value = clamp(answer.value)
      add(earned, temperament, (value / 100) * 3)
    }
    return { earned, max }
  }

  const { left, right } = poles(question)
  for (const temperament of new Set([...left, ...right])) add(max, temperament, 3)
  if (answer.kind === "slider") {
    const t = clamp(answer.value) / 100
    for (const temperament of left) add(earned, temperament, (1 - t) * 3)
    for (const temperament of right) add(earned, temperament, t * 3)
  }
  return { earned, max }
}

function clamp(value: number) {
  if (Number.isNaN(value)) return 0
  return Math.min(100, Math.max(0, value))
}

export function summarize(
  answers: Record<string, Answer>,
  questions: Question[] = QUESTIONS,
): { raw: Scores; max: Scores; percent: Scores; forced: Scores } {
  const raw = emptyScores()
  const max = emptyScores()
  const forced = emptyScores()

  for (const question of questions) {
    const answer = answers[question.id]
    if (!answer) continue
    const part = contribution(question, answer)
    for (const temperament of TEMPERAMENTS) {
      raw[temperament] += part.earned[temperament]
      max[temperament] += part.max[temperament]
      if (question.type === "scenario" || question.type === "word" || question.type === "picture") {
        forced[temperament] += part.earned[temperament]
      }
    }
  }

  const percent = emptyScores()
  for (const temperament of TEMPERAMENTS) {
    percent[temperament] = max[temperament] === 0 ? 0 : (raw[temperament] / max[temperament]) * 100
  }
  return { raw, max, percent, forced }
}

export function maximums(questions: Question[] = QUESTIONS): Scores {
  const max = emptyScores()
  for (const question of questions) {
    const blank = contribution(question, { kind: "tap", value: 0 })
    for (const temperament of TEMPERAMENTS) max[temperament] += blank.max[temperament]
  }
  return max
}

const TIE_ORDER: Temperament[] = ["sanguine", "choleric", "melancholic", "phlegmatic"]

export function rankTemperaments(percent: Scores, forced: Scores): Temperament[] {
  return [...TEMPERAMENTS].sort((a, b) => {
    const byPercent = percent[b] - percent[a]
    if (Math.abs(byPercent) > 0.05) return byPercent
    const byForced = forced[b] - forced[a]
    if (Math.abs(byForced) > 0.001) return byForced
    return TIE_ORDER.indexOf(a) - TIE_ORDER.indexOf(b)
  })
}

export function buildResult(
  answers: Record<string, Answer>,
  timings: Record<string, number>,
  questions: Question[] = QUESTIONS,
): Result {
  const { raw, percent, forced } = summarize(answers, questions)
  const [primary, secondary] = rankTemperaments(percent, forced)
  return {
    raw,
    percent,
    primary,
    secondary,
    strong: percent[primary] - percent[secondary] >= 25,
    quality: answerQuality(Object.values(timings), tapValues(answers, questions)),
  }
}

function tapValues(answers: Record<string, Answer>, questions: Question[]) {
  const values: number[] = []
  for (const question of questions) {
    if (question.type !== "tap") continue
    const answer = answers[question.id]
    if (answer?.kind === "tap") values.push(answer.value)
  }
  return values
}

export function answerQuality(timings: number[], tapAnswers: number[]): Quality {
  const fastShare = timings.length === 0 ? 0 : timings.filter((ms) => ms < 1200).length / timings.length
  const median = medianOf(timings)
  const uniform =
    tapAnswers.length >= 6 &&
    tapAnswers.filter((value) => value === mode(tapAnswers)).length / tapAnswers.length >= 0.75
  if ((timings.length >= 8 && (median < 1500 || fastShare >= 0.5)) || uniform) return "rushed"
  return "thoughtful"
}

function medianOf(values: number[]) {
  if (values.length === 0) return Number.POSITIVE_INFINITY
  const sorted = [...values].sort((a, b) => a - b)
  return sorted[Math.floor(sorted.length / 2)]
}

function mode(values: number[]) {
  const counts = new Map<number, number>()
  for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1)
  let best = values[0] ?? 0
  for (const [value, count] of counts) {
    if (count > (counts.get(best) ?? 0)) best = value
  }
  return best
}

export function shouldNudge(recentMs: number[]) {
  const last = recentMs.slice(-3)
  return last.length === 3 && last.every((ms) => ms < 1200)
}

export type PeekLean =
  | { kind: "mix"; first: Temperament; second: Temperament }
  | { kind: "lean"; temperament: Temperament; second: Temperament }

export function peekLean(answers: Record<string, Answer>, questions: Question[] = QUESTIONS): PeekLean {
  const { percent, forced } = summarize(answers, questions)
  const [first, second] = rankTemperaments(percent, forced)
  if (percent[first] - percent[second] <= 8) return { kind: "mix", first, second }
  return { kind: "lean", temperament: first, second }
}

export function answeredCount(answers: Record<string, Answer>) {
  return QUESTIONS.filter((question) => {
    const answer = answers[question.id]
    if (!answer) return false
    if (answer.kind === "choices") return answer.choiceIds.length > 0
    return true
  }).length
}

export function isComplete(answers: Record<string, Answer>) {
  return answeredCount(answers) === QUESTION_COUNT
}

export { QUESTION_COUNT }
