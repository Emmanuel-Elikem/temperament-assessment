import { useEffect, useState } from "react"
import { useNavigate, useParams } from "react-router"

import { Shell } from "@/components/Shell.tsx"
import { Button } from "@/components/ui/button"
import { WHY_IT_MATTERS } from "@/data/copy.ts"
import { blendText, PROFILES } from "@/data/temperaments.ts"
import { celebrate } from "@/lib/confetti.ts"
import { loadTest, type PublicParticipant } from "@/lib/api.ts"
import { localTest } from "@/lib/localTests.ts"
import { downloadResult } from "@/lib/pdf.ts"
import { TEMPERAMENTS } from "@/lib/types.ts"

export function ResultPage() {
  const { id = "" } = useParams()
  const navigate = useNavigate()
  const [participant, setParticipant] = useState<PublicParticipant | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let gone = false
    const onThisPhone = localTest(id)
    if (!onThisPhone) return
    loadTest(id, onThisPhone.deviceKey)
      .then((result) => {
        if (gone) return
        if (result.participant.status !== "complete" || !result.participant.result) {
          navigate(`/test/${id}`, { replace: true })
          return
        }
        setParticipant(result.participant)
        const primary = PROFILES[result.participant.result.primary]
        celebrate([primary.color, "#F4E4C4", "#7A1F2B"])
      })
      .catch((caught: unknown) => {
        if (!gone) setError(caught instanceof Error ? caught.message : "We could not open this result.")
      })
    return () => {
      gone = true
    }
  }, [id, navigate])

  if (!localTest(id)) {
    return (
      <Shell>
        <h1 className="font-heading text-3xl">Result stays on that phone</h1>
        <p className="mt-2 text-sm text-muted-foreground">Open the phone that took the test and download it there.</p>
        <Button className="mt-4" onClick={() => navigate("/")}>Start again</Button>
      </Shell>
    )
  }

  if (error) {
    return (
      <Shell>
        <h1 className="font-heading text-3xl">Result not found</h1>
        <p className="mt-2 text-sm text-muted-foreground">{error}</p>
        <Button className="mt-4" onClick={() => navigate("/")}>Start again</Button>
      </Shell>
    )
  }

  if (!participant?.result) {
    return (
      <Shell>
        <p className="text-sm text-muted-foreground">Preparing your result...</p>
      </Shell>
    )
  }

  const result = participant.result
  const primary = PROFILES[result.primary]
  const secondary = PROFILES[result.secondary]

  return (
    <Shell>
      <p className="text-xs font-medium tracking-[0.16em] text-primary uppercase">{participant.name}</p>
      <div className="mt-3 rounded-3xl p-5 text-white" style={{ background: primary.color }} data-testid="result-hero">
        <p className="text-xs tracking-[0.16em] uppercase opacity-80">Your temperament</p>
        <h1 className="font-heading mt-1 text-4xl">{primary.label}</h1>
        <p className="text-lg">{primary.nickname}</p>
        <p className="mt-3 text-sm leading-relaxed">
          With a {secondary.label.toLowerCase()} side, {secondary.nickname.toLowerCase()}.
          {result.strong ? " This primary shape is strong." : " The two are close enough to shape each other."}
        </p>
      </div>

      <div className="mt-4 space-y-2">
        {TEMPERAMENTS.map((temperament) => {
          const profile = PROFILES[temperament]
          const percent = Math.round(result.percent[temperament])
          return (
            <div key={temperament}>
              <div className="mb-1 flex justify-between text-xs">
                <span>{profile.label}</span>
                <span className="tabular-nums">{percent}%</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-muted">
                <div className="h-full rounded-full" style={{ width: `${percent}%`, background: profile.color }} />
              </div>
            </div>
          )
        })}
      </div>

      <section className="mt-6">
        <p className="text-sm leading-relaxed">{primary.affirmation}</p>
        <p className="mt-2 text-xs text-muted-foreground">You are fearfully and wonderfully made. Psalm 139:14</p>
      </section>

      <section className="mt-6">
        <h2 className="font-heading text-xl">What this means</h2>
        <p className="mt-2 text-sm leading-relaxed text-foreground/85">{primary.summary}</p>
        <p className="mt-2 text-sm leading-relaxed text-foreground/85">{blendText(result.primary, result.secondary, result.strong)}</p>
      </section>

      <section className="mt-6">
        <h2 className="font-heading text-xl">Your strengths, and the trade-off</h2>
        <ul className="mt-3 space-y-3">
          {primary.strengths.map((item) => (
            <li key={item.strength} className="rounded-2xl border border-border bg-card p-3">
              <p className="text-sm font-medium">{item.strength}</p>
              <p className="mt-1 text-sm text-muted-foreground">{item.tradeoff}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-6">
        <h2 className="font-heading text-xl">Your growth plan</h2>
        <ol className="mt-3 space-y-3">
          {primary.growth.map((step, index) => (
            <li key={step.scripture} className="text-sm leading-relaxed">
              <span className="font-medium">{index + 1}. </span>
              {step.step}
              <span className="mt-0.5 block text-xs text-muted-foreground">{step.scripture}</span>
            </li>
          ))}
        </ol>
      </section>

      <section className="mt-6">
        <h2 className="font-heading text-xl">People in the Bible like you</h2>
        <div className="mt-3 space-y-3">
          {primary.figures.map((figure) => (
            <article key={figure.name} className="rounded-2xl border border-border bg-card p-4">
              <h3 className="font-heading text-lg">{figure.name}</h3>
              <p className="mt-1 text-sm leading-relaxed">{figure.who}</p>
              <p className="text-xs text-muted-foreground">{figure.whoRef}</p>
              <p className="mt-2 text-sm"><span className="font-medium">Strength. </span>{figure.strength}</p>
              <p className="mt-1 text-sm"><span className="font-medium">Struggle. </span>{figure.struggle}</p>
              <p className="text-xs text-muted-foreground">{figure.struggleRef}</p>
              <p className="mt-1 text-sm"><span className="font-medium">How God used them. </span>{figure.used}</p>
              <p className="text-xs text-muted-foreground">{figure.usedRef}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="mt-6">
        <h2 className="font-heading text-xl">How you lead and serve</h2>
        <p className="mt-2 text-sm leading-relaxed">{primary.ministry}</p>
        <ul className="mt-3 space-y-2">
          {primary.withOthers.map((tip) => (
            <li key={tip.temperament} className="text-sm leading-relaxed">
              <span className="font-medium">With {PROFILES[tip.temperament].label} leaders. </span>
              {tip.tip}
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-6">
        <h2 className="font-heading text-xl">{WHY_IT_MATTERS.title}</h2>
        {WHY_IT_MATTERS.paragraphs.map((paragraph) => (
          <p key={paragraph.slice(0, 24)} className="mt-2 text-sm leading-relaxed text-foreground/85">{paragraph}</p>
        ))}
        <p className="mt-2 text-xs text-muted-foreground">{WHY_IT_MATTERS.verses.join(" · ")}</p>
      </section>

      {result.quality === "rushed" ? (
        <p className="mt-6 rounded-2xl bg-muted p-3 text-sm text-muted-foreground">
          This one looks quick. If you tapped without reading, take it once more slowly. The pastor can clear the first try.
        </p>
      ) : null}

      <Button
        data-testid="download-pdf"
        className="mt-6 h-11 w-full"
        onClick={() => downloadResult(participant.name, result)}
      >
        Download your result
      </Button>
      <Button variant="ghost" className="mt-2 w-full" onClick={() => navigate("/")}>
        Back home
      </Button>
    </Shell>
  )
}
