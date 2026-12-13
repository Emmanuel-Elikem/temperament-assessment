import {
  BookOpen,
  Check,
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

const YES = ["Not like me", "A little", "Mostly me", "Very much me"] as const
const ALWAYS = ["Never", "Rarely", "Sometimes", "Almost always"] as const

export function QuestionCard({
  question,
  answer,
  selectedChoices,
  slider,
  onSlider,
  onChoose,
  onToggleChoice,
  onTap,
}: {
  question: Question
  answer: Answer | undefined
  selectedChoices: string[]
  slider: number
  onSlider: (value: number) => void
  onChoose: (choiceId: string) => void
  onToggleChoice: (choiceId: string) => void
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
  const maxSelections = question.maxSelections ?? 1
  const isMulti = maxSelections > 1
  const singleSelected = answer?.kind === "choice" ? answer.choiceId : undefined
  const pictures = question.type === "picture"
  const atLimit = isMulti && selectedChoices.length >= maxSelections

  return (
    <div>
      {isMulti ? (
        <p className="mb-3 text-xs font-medium text-primary" data-testid="multi-select-status">
          {selectedChoices.length === 0
            ? `Choose up to ${maxSelections}, then tap Next`
            : `${selectedChoices.length} of ${maxSelections} chosen${atLimit ? " · tap one to change" : ""}`}
        </p>
      ) : null}
      <div className={pictures ? "grid grid-cols-2 gap-2" : "space-y-2"} role="group" aria-label="Your answer">
        {choices.map((choice) => {
          const Icon = choice.icon ? ICONS[choice.icon] : undefined
          const active = isMulti ? selectedChoices.includes(choice.id) : singleSelected === choice.id
          const muted = atLimit && !active
          return (
            <button
              key={choice.id}
              type="button"
              data-testid={`choice-${choice.id}`}
              aria-pressed={active}
              onClick={() => (isMulti ? onToggleChoice(choice.id) : onChoose(choice.id))}
              className={`relative w-full rounded-2xl border text-left transition ${
                pictures ? "min-h-32 p-3" : "min-h-14 px-4 py-3"
              } ${
                active
                  ? "border-primary bg-primary text-primary-foreground"
                  : muted
                    ? "border-border bg-card/60 text-muted-foreground hover:border-primary/30"
                    : "border-border bg-card hover:border-primary/40"
              }`}
            >
              {isMulti ? (
                <span
                  aria-hidden="true"
                  className={`absolute top-3 right-3 flex size-5 items-center justify-center rounded-full border ${
                    active
                      ? "border-primary-foreground/60 bg-primary-foreground/20 text-primary-foreground"
                      : "border-border bg-background/60"
                  }`}
                >
                  {active ? <Check className="size-3.5" strokeWidth={2.5} /> : null}
                </span>
              ) : null}
              {Icon ? <Icon className="mb-2 size-6" aria-hidden="true" /> : null}
              <span
                className={`${pictures ? "block text-sm font-medium leading-snug" : "block text-sm leading-snug"} ${
                  isMulti ? "pr-7" : ""
                }`}
              >
                {choice.label}
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
