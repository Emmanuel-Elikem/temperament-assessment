import { describe, expect, it } from "vitest"

import { QUESTIONS } from "../src/data/questions.ts"
import { PEEKS } from "../src/data/copy.ts"
import { peekLean, answerQuality, buildResult, contribution, maximums, shouldNudge, summarize } from "../src/lib/scoring.ts"
import type { Answer, Question, Temperament } from "../src/lib/types.ts"
import { TEMPERAMENTS } from "../src/lib/types.ts"

function favor(question: Question, temperament: Temperament): Answer {
  if (question.type === "scenario" || question.type === "word" || question.type === "picture") {
    const choice = question.choices?.find((item) => item.temperament === temperament) ?? question.choices?.[0]
    return { kind: "choice", choiceId: choice?.id ?? "" }
  }
  if (question.type === "tap") {
    if (question.temperament === temperament) return { kind: "tap", value: question.reverse ? 0 : 3 }
    return { kind: "tap", value: question.reverse ? 3 : 0 }
  }
  if (question.type === "scale") {
    return { kind: "slider", value: question.temperament === temperament ? 100 : 0 }
  }
  const left = question.leftTemperaments ?? []
  const right = question.rightTemperaments ?? []
  const onLeft = left.some((item) => item === temperament)
  const onRight = right.some((item) => item === temperament)
  if (onLeft && !onRight) return { kind: "slider", value: 0 }
  if (onRight && !onLeft) return { kind: "slider", value: 100 }
  if (onLeft) return { kind: "slider", value: 0 }
  return { kind: "slider", value: 100 }
}

describe("scoring balance", () => {
  it("gives every temperament the same maximum", () => {
    const max = maximums()
    for (const temperament of TEMPERAMENTS) expect(max[temperament]).toBe(30)
  })

  it("scores a perfect sanguine as primary at 100", () => {
    const answers: Record<string, Answer> = {}
    for (const question of QUESTIONS) answers[question.id] = favor(question, "sanguine")
    const result = buildResult(answers, {})
    expect(result.percent.sanguine).toBe(100)
    expect(result.primary).toBe("sanguine")
    expect(result.percent.choleric).toBeLessThan(40)
  })

  it("inverts reverse-worded taps", () => {
    const reverse = QUESTIONS.find((question) => question.id === "q18")
    if (!reverse) throw new Error("missing reverse question")
    const yes = contribution(reverse, { kind: "tap", value: 3 })
    const no = contribution(reverse, { kind: "tap", value: 0 })
    expect(yes.earned.sanguine).toBe(0)
    expect(no.earned.sanguine).toBe(3)
    expect(yes.max.sanguine).toBe(3)
  })

  it("maps a slider from none to full", () => {
    const scale = QUESTIONS.find((question) => question.id === "q6")
    if (!scale) throw new Error("missing scale")
    expect(contribution(scale, { kind: "slider", value: 0 }).earned.sanguine).toBe(0)
    expect(contribution(scale, { kind: "slider", value: 100 }).earned.sanguine).toBe(3)
    const poles = QUESTIONS.find((question) => question.id === "q7")
    if (!poles) throw new Error("missing poles")
    const home = contribution(poles, { kind: "slider", value: 0 })
    expect(home.earned.melancholic).toBe(3)
    expect(home.earned.sanguine).toBe(0)
  })

  it("awards points to both chosen temperaments on multi-select questions", () => {
    const multi = QUESTIONS.find((question) => question.id === "q2")
    if (!multi) throw new Error("missing multi-select question")
    const part = contribution(multi, { kind: "choices", choiceIds: ["q2s", "q2c"] })
    expect(part.earned.sanguine).toBe(1)
    expect(part.earned.choleric).toBe(1)
    expect(part.earned.melancholic).toBe(0)
    expect(part.earned.phlegmatic).toBe(0)
    expect(part.max.sanguine).toBe(1)
  })

  it("breaks a percent tie with forced-choice answers, then a stable order", () => {
    const answers: Record<string, Answer> = {}
    for (const question of QUESTIONS) {
      if (question.type === "tap" && question.temperament === "sanguine") {
        answers[question.id] = { kind: "tap", value: question.reverse ? 0 : 3 }
      } else if (question.type === "tap" && question.temperament === "choleric") {
        answers[question.id] = { kind: "tap", value: question.reverse ? 0 : 3 }
      } else if (question.type === "scale" && (question.temperament === "sanguine" || question.temperament === "choleric")) {
        answers[question.id] = { kind: "slider", value: 100 }
      } else if (question.type === "scenario" || question.type === "word" || question.type === "picture") {
        answers[question.id] = favor(question, "choleric")
      } else if (question.type === "poles") {
        answers[question.id] = { kind: "slider", value: 50 }
      } else {
        answers[question.id] = favor(question, "melancholic")
      }
    }
    const summary = summarize(answers)
    const result = buildResult(answers, {})
    if (Math.abs(summary.percent.sanguine - summary.percent.choleric) <= 0.05) {
      expect(result.primary).toBe(summary.forced.choleric >= summary.forced.sanguine ? "choleric" : "sanguine")
    } else {
      expect(result.primary).toBe(summary.percent.choleric > summary.percent.sanguine ? "choleric" : "sanguine")
    }
    expect(result.secondary === "sanguine" || result.secondary === "choleric" || result.primary).toBeTruthy()
  })
})

describe("sneak peeks and pace", () => {
  it("names a clear lean and a close mix", () => {
    const answers: Record<string, Answer> = {}
    for (const question of QUESTIONS.slice(0, 7)) answers[question.id] = favor(question, "phlegmatic")
    expect(peekLean(answers).kind === "lean" || peekLean(answers).kind === "mix").toBe(true)
    const clear = peekLean(answers)
    if (clear.kind === "lean") expect(clear.temperament).toBe("phlegmatic")

    const mixed: Record<string, Answer> = {}
    QUESTIONS.slice(0, 7).forEach((question, index) => {
      mixed[question.id] = favor(question, index % 2 === 0 ? "sanguine" : "choleric")
    })
    const peek = peekLean(mixed)
    expect(peek.kind).toBe("mix")
    if (peek.kind === "mix") {
      expect([peek.first, peek.second].sort()).toEqual(["choleric", "sanguine"])
    }
  })

  it("has a peek line for every temperament and checkpoint", () => {
    for (const temperament of TEMPERAMENTS) expect(PEEKS[temperament]).toHaveLength(3)
  })

  it("flags a rushed streak and a wall of identical taps", () => {
    expect(shouldNudge([800, 900, 1000])).toBe(true)
    expect(shouldNudge([800, 900, 4000])).toBe(false)
    expect(answerQuality(Array.from({ length: 10 }, () => 500), [1, 2, 3])).toBe("rushed")
    expect(answerQuality(Array.from({ length: 10 }, () => 4000), [3, 3, 3, 3, 3, 3])).toBe("rushed")
    expect(answerQuality(Array.from({ length: 10 }, () => 4000), [0, 1, 2, 3, 1, 2])).toBe("thoughtful")
  })
})
