import { Flame } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { useNavigate, useParams } from "react-router"
import { toast } from "sonner"

import { PeekScreen } from "@/components/PeekScreen.tsx"
import { QuestionCard } from "@/components/QuestionCard.tsx"
import { Shell } from "@/components/Shell.tsx"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { ENCOURAGEMENT, NUDGE, progressCaption } from "@/data/copy.ts"
import { QUESTIONS, QUESTION_COUNT, sectionOf } from "@/data/questions.ts"
import { finishTest, loadTest, saveAnswers, type PublicParticipant } from "@/lib/api.ts"
import { localTest, rememberTest } from "@/lib/localTests.ts"
import { answeredCount, peekLean, shouldNudge, type PeekLean } from "@/lib/scoring.ts"
import type { Answer } from "@/lib/types.ts"

const CHECKPOINTS = [7, 14, 21]

export function TestPage() {
  const { id = "" } = useParams()
  const navigate = useNavigate()
  const [participant, setParticipant] = useState<PublicParticipant | null>(null)
  const [answers, setAnswers] = useState<Record<string, Answer>>({})
  const [timings, setTimings] = useState<Record<string, number>>({})
  const [index, setIndex] = useState(0)
  const [sliderDraft, setSliderDraft] = useState<{ index: number; value: number } | null>(null)
  const [multiDraft, setMultiDraft] = useState<{ index: number; choiceIds: string[] } | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [save, setSave] = useState<"saved" | "saving" | "error">("saved")
  const [streak, setStreak] = useState(0)
  const [peek, setPeek] = useState<{ lean: PeekLean; checkpoint: number } | null>(null)
  const [calculating, setCalculating] = useState(false)
  const shownAt = useRef(0)
  const deviceKey = useRef("")
  const recent = useRef<number[]>([])
  const busy = useRef(false)
  const pending = useRef<number | "end" | null>(null)

  useEffect(() => {
    let gone = false
    const onThisPhone = localTest(id)
    if (!onThisPhone) return
    deviceKey.current = onThisPhone.deviceKey
    loadTest(id, onThisPhone.deviceKey)
      .then((result) => {
        if (gone) return
        if (result.participant.status === "complete") {
          navigate(`/result/${result.participant.id}`, { replace: true })
          return
        }
        setParticipant(result.participant)
        setAnswers(result.participant.answers)
        setTimings(result.participant.timings)
        const firstOpen = QUESTIONS.findIndex((question) => !result.participant.answers[question.id])
        setIndex(firstOpen === -1 ? 0 : firstOpen)
        shownAt.current = performance.now()
      })
      .catch((caught: unknown) => {
        if (!gone) setError(caught instanceof Error ? caught.message : "We could not open this test.")
      })
    return () => {
      gone = true
    }
  }, [id, navigate])

  useEffect(() => {
    if (!calculating || !participant) return
    const timer = window.setTimeout(() => {
      finishTest(participant.id, deviceKey.current)
        .then((result) => {
          const kept = localTest(participant.id)
          if (kept) {
            rememberTest({
              ...kept,
              status: "complete",
              answered: Object.keys(result.participant.answers).length,
            })
          }
          navigate(`/result/${participant.id}`)
        })
        .catch((caught: unknown) => {
          setCalculating(false)
          toast.error(caught instanceof Error ? caught.message : "We could not finish the test.")
        })
    }, 1300)
    return () => window.clearTimeout(timer)
  }, [calculating, navigate, participant])

  const question = QUESTIONS[index]
  const currentAnswer = question ? answers[question.id] : undefined
  const savedSlider = currentAnswer?.kind === "slider" ? currentAnswer.value : 50
  const slider = sliderDraft?.index === index ? sliderDraft.value : savedSlider
  const maxSelections = question?.maxSelections ?? 1
  const isMulti = maxSelections > 1
  const savedChoices =
    currentAnswer?.kind === "choices"
      ? currentAnswer.choiceIds
      : currentAnswer?.kind === "choice"
        ? [currentAnswer.choiceId]
        : []
  const selectedChoices = multiDraft?.index === index ? multiDraft.choiceIds : savedChoices
  const count = answeredCount(answers)
  const section = sectionOf(index)

  function stamp(questionId: string) {
    const ms = Math.max(250, Math.round(performance.now() - shownAt.current))
    const next = { ...timings, [questionId]: ms }
    setTimings(next)
    recent.current = [...recent.current, ms].slice(-3)
    if (shouldNudge(recent.current)) toast(NUDGE, { id: "slow-down" })
    return next
  }

  async function commit(nextAnswers: Record<string, Answer>, nextTimings: Record<string, number>, nextIndex: number | "end") {
    if (busy.current) return
    busy.current = true
    setSave("saving")
    try {
      await saveAnswers(id, deviceKey.current, nextAnswers, nextTimings)
      setSave("saved")
      const kept = localTest(id)
      if (kept) {
        rememberTest({ ...kept, answered: Object.keys(nextAnswers).length, status: "in_progress" })
      }
    } catch (caught) {
      setSave("error")
      toast.error(caught instanceof Error ? caught.message : "Not saved. Check your connection.")
      busy.current = false
      return
    }
    const answered = answeredCount(nextAnswers)
    const checkpoint = CHECKPOINTS.indexOf(answered)
    if (checkpoint >= 0 && !sessionStorage.getItem(`flc-peek-${id}-${answered}`)) {
      sessionStorage.setItem(`flc-peek-${id}-${answered}`, "1")
      pending.current = nextIndex
      setPeek({ lean: peekLean(nextAnswers), checkpoint })
      busy.current = false
      return
    }
    if (nextIndex === "end") {
      setCalculating(true)
      busy.current = false
      return
    }
    shownAt.current = performance.now()
    setIndex(nextIndex)
    busy.current = false
  }

  function advance(nextAnswers: Record<string, Answer>, nextTimings: Record<string, number>) {
    setStreak((value) => value + 1)
    const nextIndex = index + 1 >= QUESTION_COUNT ? "end" : index + 1
    void commit(nextAnswers, nextTimings, nextIndex)
  }

  const onThisPhone = localTest(id)

  if (!onThisPhone) {
    return (
      <Shell>
        <h1 className="font-heading text-3xl">Started on another phone</h1>
        <p className="mt-2 text-sm text-muted-foreground">This test stays on the phone that began it. Start again here with your name, and download the result before you leave.</p>
        <Button className="mt-4" onClick={() => navigate("/")}>Back to the start</Button>
      </Shell>
    )
  }

  if (error) {
    return (
      <Shell>
        <h1 className="font-heading text-3xl">We lost this page</h1>
        <p className="mt-2 text-sm text-muted-foreground">{error}</p>
        <Button className="mt-4" onClick={() => navigate("/")}>
          Back to the start
        </Button>
      </Shell>
    )
  }

  if (!participant || !question) {
    return (
      <Shell>
        <p className="text-sm text-muted-foreground">Opening your test...</p>
      </Shell>
    )
  }

  const encouragement = ENCOURAGEMENT[Math.floor(count / 3) % ENCOURAGEMENT.length]
  const isSlider = question.type === "scale" || question.type === "poles"

  return (
    <Shell>
      <div className="mb-4 flex items-center justify-between gap-3">
        <p className="text-xs font-medium tracking-[0.16em] text-primary uppercase">{section?.title}</p>
        <p className="flex items-center gap-1 text-xs text-muted-foreground" data-testid="streak">
          <Flame className={streak >= 5 ? "size-4 text-orange-600" : "size-3.5 text-orange-500"} aria-hidden="true" />
          {streak} in a row
        </p>
      </div>
      <div className="mb-1 flex items-center justify-between text-xs">
        <span className="font-medium">{progressCaption(count, QUESTION_COUNT)}</span>
        <span className="tabular-nums text-muted-foreground">{count}/{QUESTION_COUNT}</span>
      </div>
      <Progress value={(count / QUESTION_COUNT) * 100} aria-label="Progress" />
      <p className="mt-2 text-xs text-muted-foreground">{encouragement}</p>
      <p className="mt-1 text-[0.7rem] text-muted-foreground">
        {save === "saving" ? "Saving..." : save === "error" ? "Not saved yet" : "Saved"}
        {section ? ` · ${section.kicker}` : ""}
      </p>

      <div className="mt-6" data-testid="question" data-question-id={question.id} data-multi-select={isMulti ? "true" : "false"}>
        <h1 className="font-heading text-2xl leading-snug text-balance">{question.prompt}</h1>
        {question.hint ? <p className="mt-2 text-sm text-muted-foreground">{question.hint}</p> : null}
        <div className="mt-5">
          <QuestionCard
            question={question}
            answer={answers[question.id]}
            selectedChoices={selectedChoices}
            slider={slider}
            onSlider={(value) => setSliderDraft({ index, value })}
            onChoose={(choiceId) => {
              const next = { ...answers, [question.id]: { kind: "choice" as const, choiceId } }
              setAnswers(next)
              advance(next, stamp(question.id))
            }}
            onToggleChoice={(choiceId) => {
              const already = selectedChoices.includes(choiceId)
              if (already) {
                setMultiDraft({ index, choiceIds: selectedChoices.filter((item) => item !== choiceId) })
                return
              }
              if (selectedChoices.length >= maxSelections) {
                toast(`You can choose up to ${maxSelections}. Tap a chosen option to switch.`, { id: "multi-limit" })
                return
              }
              setMultiDraft({ index, choiceIds: [...selectedChoices, choiceId] })
            }}
            onTap={(value) => {
              const next = { ...answers, [question.id]: { kind: "tap" as const, value } }
              setAnswers(next)
              advance(next, stamp(question.id))
            }}
          />
        </div>
      </div>

      <div className="mt-6 flex gap-2">
        <Button
          type="button"
          variant="outline"
          className="h-11 flex-1 bg-card"
          disabled={index === 0 || calculating}
          onClick={() => {
            shownAt.current = performance.now()
            setIndex((value) => Math.max(0, value - 1))
          }}
        >
          Back
        </Button>
        {isSlider || isMulti || answers[question.id] ? (
          <Button
            type="button"
            data-testid="next-question"
            className="h-11 flex-1"
            disabled={calculating || (isMulti && selectedChoices.length === 0)}
            onClick={() => {
              if (isMulti) {
                if (selectedChoices.length === 0) return
                const next = {
                  ...answers,
                  [question.id]: { kind: "choices" as const, choiceIds: selectedChoices },
                }
                setAnswers(next)
                advance(next, stamp(question.id))
                return
              }
              if (!isSlider && answers[question.id]) {
                shownAt.current = performance.now()
                setIndex((value) => Math.min(QUESTION_COUNT - 1, value + 1))
                return
              }
              const next = { ...answers, [question.id]: { kind: "slider" as const, value: slider } }
              setAnswers(next)
              advance(next, stamp(question.id))
            }}
          >
            {index === QUESTION_COUNT - 1 ? "See my result" : "Next"}
          </Button>
        ) : null}
      </div>

      {peek ? (
        <PeekScreen
          lean={peek.lean}
          checkpoint={peek.checkpoint}
          answered={CHECKPOINTS[peek.checkpoint] ?? count}
          total={QUESTION_COUNT}
          onContinue={() => {
            const next = pending.current
            pending.current = null
            setPeek(null)
            if (next === "end") setCalculating(true)
            else if (typeof next === "number") {
              shownAt.current = performance.now()
              setIndex(next)
            }
          }}
        />
      ) : null}

      {calculating ? (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#2a160f]/55 p-6" data-testid="calculating">
          <div className="w-full max-w-sm rounded-3xl bg-card p-6 text-center">
            <p className="font-heading text-2xl">Reading the pattern...</p>
            <p className="mt-2 text-sm text-muted-foreground">Putting your four colors side by side.</p>
          </div>
        </div>
      ) : null}
    </Shell>
  )
}
