import {
  BookOpen,
  ClipboardList,
  Coffee,
  Flag,
  MessagesSquare,
  PartyPopper,
  TreePalm,
  Users,
  type LucideIcon,
} from "lucide-react"

import { ColorSlider } from "@/components/ColorSlider.tsx"
import { shuffle } from "@/lib/shuffle.ts"
import type { Answer, Question } from "@/lib/types.ts"

const ICONS: Record<string, LucideIcon> = {
  BookOpen,
  ClipboardList,
  Coffee,
  Flag,
  MessagesSquare,
  PartyPopper,
  TreePalm,
  Users,
}

const YES = ["No", "Not sure", "Maybe", "Yes"] as const
const ALWAYS = ["Never", "Rarely", "Often", "Always"] as const

export function QuestionCard({
  question,
  answer,
  slider,
  onSlider,
  onChoose,
  onTap,
}: {
  question: Question
  answer: Answer | undefined
  slider: number
  onSlider: (value: number) => void
  onChoose: (choiceId: string) => void
  onTap: (value: 0 | 1 | 2 | 3) => void
}) {
  if (question.type === "scale" || question.type === "poles") {
    return (
      <ColorSlider
        value={slider}
        onChange={onSlider}
        leftLabel={question.type === "poles" ? (question.leftLabel ?? "Less") : (question.lowLabel ?? "Not me")}
        rightLabel={question.type === "poles" ? (question.rightLabel ?? "More") : (question.highLabel ?? "So me")}
        leftColor={question.leftColor ?? "#E15B4A"}
        rightColor={question.rightColor ?? "#2F9E6B"}
      />
    )
  }

  if (question.type === "tap") {
    const labels = question.tapStyle === "always" ? ALWAYS : YES
    const selected = answer?.kind === "tap" ? answer.value : undefined
    return (
      <div className="grid grid-cols-2 gap-2" role="group" aria-label="Your answer">
        {labels.map((label, index) => {
          const value = index as 0 | 1 | 2 | 3
          const active = selected === value
          return (
            <button
              key={label}
              type="button"
              data-testid={`tap-${value}`}
              aria-pressed={active}
              onClick={() => onTap(value)}
              className={`min-h-14 rounded-2xl border px-3 text-sm font-medium transition ${
                active
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-card hover:border-primary/40"
              }`}
            >
              {label}
            </button>
          )
        })}
      </div>
    )
  }

  const choices = shuffle(question.choices ?? [], question.id)
  const selected = answer?.kind === "choice" ? answer.choiceId : undefined
  const pictures = question.type === "picture"

  return (
    <div className={pictures ? "grid grid-cols-2 gap-2" : "space-y-2"} role="group" aria-label="Your answer">
      {choices.map((choice) => {
        const Icon = choice.icon ? ICONS[choice.icon] : undefined
        const active = selected === choice.id
        return (
          <button
            key={choice.id}
            type="button"
            data-testid={`choice-${choice.id}`}
            aria-pressed={active}
            onClick={() => onChoose(choice.id)}
            className={`rounded-2xl border text-left transition ${
              pictures ? "min-h-32 p-3" : "min-h-14 px-4 py-3"
            } ${active ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card hover:border-primary/40"}`}
          >
            {Icon ? <Icon className="mb-2 size-6" aria-hidden="true" /> : null}
            <span className={pictures ? "block text-sm font-medium leading-snug" : "text-sm leading-snug"}>{choice.label}</span>
          </button>
        )
      })}
    </div>
  )
}
