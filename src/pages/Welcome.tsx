import { useState } from "react"
import { useNavigate } from "react-router"

import { Shell } from "@/components/Shell.tsx"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { HOOK } from "@/data/copy.ts"
import { QUESTION_COUNT } from "@/data/questions.ts"
import { PROFILES } from "@/data/temperaments.ts"
import { startTest } from "@/lib/api.ts"
import { listLocalTests, matchLocalTests, rememberTest, type LocalTest } from "@/lib/localTests.ts"
import { combineName, displayName, isValidName, isValidNamePart } from "@/lib/names.ts"

export function WelcomePage() {
  const navigate = useNavigate()
  const [firstName, setFirstName] = useState("")
  const [lastName, setLastName] = useState("")
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const combinedQuery = combineName(firstName, lastName)
  const matches = matchLocalTests(combinedQuery)

  function openLocal(test: LocalTest) {
    const path = test.status === "complete" ? `/result/${test.id}` : `/test/${test.id}`
    navigate(path)
  }

  async function begin() {
    const first = displayName(firstName)
    const last = displayName(lastName)
    if (!first || !isValidNamePart(first)) {
      setError("Enter your first name using letters.")
      return
    }
    if (!last || !isValidNamePart(last)) {
      setError("Enter your last name using letters.")
      return
    }
    const fullName = combineName(first, last)
    if (!isValidName(fullName)) {
      setError("Enter your first and last name, the way people in church know you.")
      return
    }
    const already = listLocalTests().find((test) => test.name.toLowerCase() === fullName.toLowerCase())
    if (already) {
      openLocal(already)
      return
    }
    setBusy(true)
    setError(null)
    try {
      const result = await startTest(first, last)
      rememberTest({
        id: result.participant.id,
        name: result.participant.name,
        deviceKey: result.deviceKey,
        status: result.participant.status,
        answered: Object.keys(result.participant.answers).length,
        total: QUESTION_COUNT,
      })
      navigate(`/test/${result.participant.id}`)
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
        <p className="text-xs text-muted-foreground">If you already started on this phone, your name will appear as you type. Another phone cannot open it.</p>
        <div className="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="first-name" className="text-sm font-medium">
              First name
            </label>
            <Input
              id="first-name"
              data-testid="first-name"
              autoComplete="given-name"
              value={firstName}
              placeholder="Ama"
              className="mt-1.5 h-12 bg-card px-3 text-base"
              onChange={(event) => {
                setFirstName(event.target.value)
                setError(null)
                setOpen(true)
              }}
              onFocus={() => setOpen(true)}
            />
          </div>
          <div>
            <label htmlFor="last-name" className="text-sm font-medium">
              Last name
            </label>
            <Input
              id="last-name"
              data-testid="last-name"
              autoComplete="family-name"
              value={lastName}
              placeholder="Mensah"
              className="mt-1.5 h-12 bg-card px-3 text-base"
              onChange={(event) => {
                setLastName(event.target.value)
                setError(null)
                setOpen(true)
              }}
              onFocus={() => setOpen(true)}
            />
          </div>
        </div>
        {open && matches.length > 0 ? (
          <ul className="absolute z-10 mt-1 w-full overflow-hidden rounded-xl border border-border bg-card shadow-lg" role="listbox">
            {matches.map((match) => (
              <li key={match.id}>
                <button
                  type="button"
                  data-testid={`match-${match.id}`}
                  className="flex w-full items-center justify-between gap-3 px-3 py-3 text-left text-sm hover:bg-muted"
                  onClick={() => {
                    const parts = match.name.split(" ")
                    setFirstName(parts[0] ?? "")
                    setLastName(parts.slice(1).join(" "))
                    setOpen(false)
                    openLocal(match)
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
