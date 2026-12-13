import { useEffect, useMemo, useState, type FormEvent } from "react"

import { Shell } from "@/components/Shell.tsx"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { blendText, PROFILES } from "@/data/temperaments.ts"
import {
  adminDelete,
  adminExport,
  adminList,
  adminLogin,
  adminStatus,
  type AdminRow,
} from "@/lib/api.ts"
import { TEMPERAMENTS, type Temperament } from "@/lib/types.ts"

const TOKEN_KEY = "flc-admin-token"

export function AdminPage() {
  const [mode, setMode] = useState<"configured" | "dev-default" | "disabled" | null>(null)
  const [devPasscode, setDevPasscode] = useState<string | null>(null)
  const [token, setToken] = useState(() => sessionStorage.getItem(TOKEN_KEY) ?? "")
  const [passcode, setPasscode] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [rows, setRows] = useState<AdminRow[] | null>(null)
  const [query, setQuery] = useState("")
  const [status, setStatus] = useState<"all" | "complete" | "in_progress">("all")
  const [temperament, setTemperament] = useState<"all" | Temperament>("all")
  const [selected, setSelected] = useState<AdminRow | null>(null)
  const [pendingDelete, setPendingDelete] = useState<AdminRow | null>(null)

  useEffect(() => {
    adminStatus()
      .then((result) => {
        setMode(result.mode)
        setDevPasscode(result.devPasscode)
      })
      .catch(() => setMode("disabled"))
  }, [])

  useEffect(() => {
    if (!token) return
    adminList(token)
      .then((result) => setRows(result.participants))
      .catch((caught: unknown) => {
        sessionStorage.removeItem(TOKEN_KEY)
        setToken("")
        setError(caught instanceof Error ? caught.message : "Sign in again.")
      })
  }, [token])

  const filtered = useMemo(() => {
    return (rows ?? []).filter((row) => {
      if (status !== "all" && row.status !== status) return false
      if (temperament !== "all" && row.result?.primary !== temperament) return false
      if (query.trim() && !row.name.toLowerCase().includes(query.trim().toLowerCase())) return false
      return true
    })
  }, [query, rows, status, temperament])

  const completed = (rows ?? []).filter((row) => row.status === "complete")
  const counts = TEMPERAMENTS.map((item) => ({
    item,
    count: completed.filter((row) => row.result?.primary === item).length,
  }))

  async function signIn(event: FormEvent) {
    event.preventDefault()
    setError(null)
    try {
      const result = await adminLogin(passcode)
      sessionStorage.setItem(TOKEN_KEY, result.token)
      setToken(result.token)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "That passcode is not right.")
    }
  }

  async function download() {
    if (!token) return
    const blob = await adminExport(token)
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.download = "first-love-temperaments.csv"
    link.click()
    URL.revokeObjectURL(url)
  }

  async function remove(row: AdminRow) {
    if (!token) return
    await adminDelete(token, row.id)
    setRows((current) => (current ?? []).filter((item) => item.id !== row.id))
    setPendingDelete(null)
    setSelected(null)
  }

  if (mode === null) {
    return <Shell><p className="text-sm text-muted-foreground">Opening the dashboard...</p></Shell>
  }

  if (mode === "disabled") {
    return (
      <Shell>
        <h1 className="font-heading text-3xl">The dashboard is locked</h1>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          Set an ADMIN_PASSWORD secret before the pastor can see results. Nothing here is open without it.
        </p>
      </Shell>
    )
  }

  if (!token) {
    return (
      <Shell>
        <h1 className="font-heading text-3xl">Pastor's dashboard</h1>
        <p className="mt-2 text-sm text-muted-foreground">See who has taken the test, and what came back.</p>
        <form className="mt-6" onSubmit={signIn}>
          <label htmlFor="passcode" className="text-sm font-medium">Passcode</label>
          <Input
            id="passcode"
            data-testid="admin-passcode"
            type="password"
            value={passcode}
            onChange={(event) => setPasscode(event.target.value)}
            className="mt-1.5 h-12 bg-card px-3"
          />
          {mode === "dev-default" && devPasscode ? (
            <p className="mt-2 text-xs text-muted-foreground">Local testing passcode: {devPasscode}</p>
          ) : null}
          {error ? <p className="mt-2 text-sm text-destructive">{error}</p> : null}
          <Button data-testid="admin-login" type="submit" className="mt-3 h-11 w-full">Open the list</Button>
        </form>
      </Shell>
    )
  }

  return (
    <Shell>
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="font-heading text-3xl">Leaders</h1>
          <p className="text-sm text-muted-foreground">First Love Church, Cape Coast</p>
        </div>
        <Button variant="outline" className="bg-card" onClick={() => { sessionStorage.removeItem(TOKEN_KEY); setToken("") }}>
          Lock
        </Button>
      </div>

      {rows === null ? <p className="mt-6 text-sm text-muted-foreground">Loading results...</p> : null}
      {error ? <p className="mt-4 text-sm text-destructive">{error}</p> : null}

      {rows ? (
        <>
          <div className="mt-5 grid grid-cols-3 gap-2">
            <Stat label="Started" value={rows.length} />
            <Stat label="Finished" value={completed.length} />
            <Stat label="In progress" value={rows.length - completed.length} />
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2">
            {counts.map(({ item, count }) => (
              <div key={item} className="rounded-2xl border border-border bg-card px-3 py-2 text-sm">
                <span className="mr-2 inline-block size-2 rounded-full" style={{ background: PROFILES[item].color }} />
                {PROFILES[item].label}
                <span className="float-right font-medium tabular-nums">{count}</span>
              </div>
            ))}
          </div>

          <div className="mt-5 space-y-2">
            <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search a name" className="h-11 bg-card px-3" data-testid="admin-search" />
            <div className="flex gap-2">
              <select className="h-10 flex-1 rounded-lg border border-input bg-card px-2 text-sm" value={status} onChange={(event) => setStatus(event.target.value as typeof status)} aria-label="Filter by status">
                <option value="all">Everyone</option>
                <option value="complete">Finished</option>
                <option value="in_progress">In progress</option>
              </select>
              <select className="h-10 flex-1 rounded-lg border border-input bg-card px-2 text-sm" value={temperament} onChange={(event) => setTemperament(event.target.value as typeof temperament)} aria-label="Filter by temperament">
                <option value="all">All temperaments</option>
                {TEMPERAMENTS.map((item) => <option key={item} value={item}>{PROFILES[item].label}</option>)}
              </select>
            </div>
            <Button variant="outline" className="w-full bg-card" data-testid="export-csv" onClick={() => void download()}>
              Download spreadsheet
            </Button>
          </div>

          {filtered.length === 0 ? (
            <p className="mt-8 text-sm text-muted-foreground">
              {rows.length === 0 ? "No leader has started yet. Share the test link after a meeting." : "Nothing matches that filter."}
            </p>
          ) : (
            <ul className="mt-4 space-y-2">
              {filtered.map((row) => (
                <li key={row.id}>
                  <button type="button" data-testid={`leader-${row.id}`} className="w-full rounded-2xl border border-border bg-card p-3 text-left" onClick={() => setSelected(row)}>
                    <span className="flex items-center justify-between gap-2">
                      <span className="font-medium">{row.name}</span>
                      {row.result ? <Badge style={{ background: PROFILES[row.result.primary].color, color: "white" }}>{PROFILES[row.result.primary].label}</Badge> : <Badge variant="outline">In progress</Badge>}
                    </span>
                    <span className="mt-1 block text-xs text-muted-foreground">
                      {row.status === "complete" && row.result
                        ? `${PROFILES[row.result.primary].label}–${PROFILES[row.result.secondary].label} · ${row.result.quality === "rushed" ? "Rushed" : "Thoughtful"}`
                        : `${row.answered} of ${row.total} answered`}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </>
      ) : null}

      <Sheet open={selected !== null} onOpenChange={(open) => { if (!open) setSelected(null) }}>
        <SheetContent side="bottom" className="max-h-[85dvh] overflow-y-auto rounded-t-3xl">
          {selected ? (
            <>
              <SheetHeader>
                <SheetTitle className="font-heading text-2xl">{selected.name}</SheetTitle>
                <SheetDescription>
                  {selected.status === "complete" ? "Finished" : "Still taking the test"}
                  {selected.completedAt ? ` · ${new Date(selected.completedAt).toLocaleDateString()}` : ""}
                </SheetDescription>
              </SheetHeader>
              <div className="px-4 pb-6">
                {selected.result ? (
                  <>
                    <p className="text-sm leading-relaxed">{PROFILES[selected.result.primary].affirmation}</p>
                    <p className="mt-2 text-sm text-muted-foreground">{blendText(selected.result.primary, selected.result.secondary, selected.result.strong)}</p>
                    <Badge className="mt-3" variant={selected.result.quality === "rushed" ? "destructive" : "secondary"}>
                      {selected.result.quality === "rushed" ? "Rushed" : "Thoughtful"}
                    </Badge>
                    <div className="mt-4 space-y-2">
                      {TEMPERAMENTS.map((item) => (
                        <div key={item} className="flex justify-between text-sm">
                          <span>{PROFILES[item].label}</span>
                          <span className="tabular-nums">{Math.round(selected.result?.percent[item] ?? 0)}%</span>
                        </div>
                      ))}
                    </div>
                  </>
                ) : (
                  <p className="text-sm text-muted-foreground">{selected.answered} of {selected.total} questions saved. They can come back by typing their name.</p>
                )}
                <Button variant="destructive" className="mt-6 w-full" onClick={() => setPendingDelete(selected)}>
                  Remove this person
                </Button>
              </div>
            </>
          ) : null}
        </SheetContent>
      </Sheet>

      <Dialog open={pendingDelete !== null} onOpenChange={(open) => { if (!open) setPendingDelete(null) }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Remove {pendingDelete?.name}?</DialogTitle>
            <DialogDescription>Their answers and result will be deleted. They can take the test again under the same name.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPendingDelete(null)}>Keep</Button>
            <Button data-testid="confirm-delete" variant="destructive" onClick={() => pendingDelete && void remove(pendingDelete)}>Remove</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Shell>
  )
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="font-heading text-2xl tabular-nums">{value}</p>
    </div>
  )
}
