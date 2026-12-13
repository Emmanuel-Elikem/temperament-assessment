import { useEffect, useState } from "react"
import { useNavigate } from "react-router"

import { Shell } from "@/components/Shell.tsx"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { HOOK } from "@/data/copy.ts"
import { PROFILES } from "@/data/temperaments.ts"
import { searchNames, startTest } from "@/lib/api.ts"
import { isValidName } from "@/lib/names.ts"
import type { SearchHit } from "@/lib/types.ts"

export function WelcomePage() {
  const navigate = useNavigate()
  const [name, setName] = useState("")
  const [matches, setMatches] = useState<SearchHit[]>([])
  const [matchQuery, setMatchQuery] = useState("")
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const query = name.trim()
    if (query.length < 2) return
    const timer = window.setTimeout(() => {
      searchNames(query)
        .then((result) => {
          setMatchQuery(query)
          setMatches(result.matches)
        })
        .catch(() => {
          setMatchQuery(query)
          setMatches([])
        })
    }, 180)
    return () => window.clearTimeout(timer)
  }, [name])

  async function begin(chosen?: string) {
    const fullName = (chosen ?? name).trim()
    if (!isValidName(fullName)) {
      setError("Enter your full name, the way people in church know you.")
      return
    }
    setBusy(true)
    setError(null)
    try {
      const result = await startTest(fullName)
      const path = result.participant.status === "complete" ? `/result/${result.participant.id}` : `/test/${result.participant.id}`
      navigate(path)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "We could not start the test.")
      setBusy(false)
    }
  }

  return (
    <Shell>
      <p className="text-xs font-medium tracking-[0.18em] text-primary uppercase">For leaders</p>
      <h1 className="font-heading mt-2 text-4xl leading-[1.05] text-balance">{HOOK.headline}</h1>
      <p className="mt-4 text-sm leading-relaxed text-foreground/80">{HOOK.body}</p>
      <p className="font-heading mt-3 text-lg text-primary">{HOOK.promise}</p>

      <div className="mt-6 grid grid-cols-2 gap-2">
        {HOOK.mystery.map((card) => (
          <div key={card.temperament} className="rounded-2xl border border-border bg-card p-3" style={{ boxShadow: `inset 4px 0 0 ${PROFILES[card.temperament].color}` }}>
            <p className="font-heading text-2xl" style={{ color: PROFILES[card.temperament].color }}>?</p>
            <p className="text-xs text-muted-foreground">{card.whisper}</p>
          </div>
        ))}
      </div>

      <ul className="mt-6 space-y-3">
        {HOOK.promises.map((item) => (
          <li key={item.title}>
            <p className="text-sm font-medium">{item.title}</p>
            <p className="text-sm text-muted-foreground">{item.text}</p>
          </li>
        ))}
      </ul>

      <form
        className="relative mt-8"
        onSubmit={(event) => {
          event.preventDefault()
          void begin()
        }}
      >
        <label htmlFor="full-name" className="text-sm font-medium">
          Your full name
        </label>
        <Input
          id="full-name"
          data-testid="full-name"
          autoComplete="name"
          value={name}
          placeholder="Ama Mensah"
          className="mt-1.5 h-12 bg-card px-3 text-base"
          onChange={(event) => {
            setName(event.target.value)
            setOpen(true)
          }}
          onFocus={() => setOpen(true)}
        />
        {open && name.trim().length >= 2 && matchQuery === name.trim() && matches.length > 0 ? (
          <ul className="absolute z-10 mt-1 w-full overflow-hidden rounded-xl border border-border bg-card shadow-lg" role="listbox">
            {matches.map((match) => (
              <li key={match.id}>
                <button
                  type="button"
                  data-testid={`match-${match.id}`}
                  className="flex w-full items-center justify-between gap-3 px-3 py-3 text-left text-sm hover:bg-muted"
                  onClick={() => {
                    setName(match.name)
                    setOpen(false)
                    void begin(match.name)
                  }}
                >
                  <span className="font-medium">{match.name}</span>
                  <span className="text-xs text-muted-foreground">
                    {match.status === "complete" ? "See result" : `${match.answered} of ${match.total}`}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        ) : null}
        {error ? <p className="mt-2 text-sm text-destructive">{error}</p> : null}
        <Button data-testid="start-test" type="submit" className="mt-3 h-11 w-full" disabled={busy}>
          {busy ? "Opening your test..." : "Start the test"}
        </Button>
      </form>

      <p className="mt-4 text-center text-xs text-muted-foreground">{HOOK.reassurances.join(" · ")}</p>
      <p className="mt-4 text-xs leading-relaxed text-muted-foreground">{HOOK.note}</p>
    </Shell>
  )
}
