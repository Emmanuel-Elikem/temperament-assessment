export const TEMPERAMENTS = [
  "sanguine",
  "choleric",
  "melancholic",
  "phlegmatic",
] as const

export type Temperament = (typeof TEMPERAMENTS)[number]

export type QuestionType =
  | "scenario"
  | "word"
  | "picture"
  | "tap"
  | "scale"
  | "poles"

export type Choice = {
  id: string
  label: string
  temperament: Temperament
  icon?: string
}

export type Question = {
  id: string
  section: 1 | 2 | 3 | 4
  type: QuestionType
  prompt: string
  hint?: string
  tapStyle?: "yes" | "always"
  reverse?: boolean
  temperament?: Temperament
  lowLabel?: string
  highLabel?: string
  leftLabel?: string
  rightLabel?: string
  leftTemperaments?: [Temperament, Temperament] | [Temperament]
  rightTemperaments?: [Temperament, Temperament] | [Temperament]
  leftColor?: string
  rightColor?: string
  choices?: Choice[]
  maxSelections?: number
}

export type Answer =
  | { kind: "choice"; choiceId: string }
  | { kind: "choices"; choiceIds: string[] }
  | { kind: "tap"; value: 0 | 1 | 2 | 3 }
  | { kind: "slider"; value: number }

export type Scores = Record<Temperament, number>

export type Quality = "thoughtful" | "rushed"

export type Result = {
  raw: Scores
  percent: Scores
  primary: Temperament
  secondary: Temperament
  strong: boolean
  quality: Quality
}

export type ParticipantStatus = "in_progress" | "complete"

export type Participant = {
  id: string
  name: string
  firstName?: string
  lastName?: string
  nameKey: string
  deviceKeyHash: string
  answers: Record<string, Answer>
  timings: Record<string, number>
  status: ParticipantStatus
  result: Result | null
  createdAt: string
  updatedAt: string
  completedAt: string | null
}

export type SearchHit = {
  id: string
  name: string
  status: ParticipantStatus
  answered: number
  total: number
}
