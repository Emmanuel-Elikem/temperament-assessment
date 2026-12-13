import { onAuthStateChanged, type User } from "firebase/auth"
import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react"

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
import { auth, logOut, signInWithGoogle } from "@/lib/firebase.ts"
import { TEMPERAMENTS, type Temperament } from "@/lib/types.ts"

const TOKEN_KEY = "flc-admin-token"

export function AdminPage() {
  const [mode, setMode] = useState<"configured" | "disabled" | null>(null)
  const [googleEnabled, setGoogleEnabled] = useState(true)
  const [authReady, setAuthReady] = useState(false)
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null)
  const [passcodeToken, setPasscodeToken] = useState(() => sessionStorage.getItem(TOKEN_KEY) ?? "")
  const [passcode, setPasscode] = useState("")
  const [signingIn, setSigningIn] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [rows, setRows] = useState<AdminRow[] | null>(null)
  const [query, setQuery] = useState("")
  const [status, setStatus] = useState<"all" | "complete" | "in_progress">("all")
  const [temperament, setTemperament] = useState<"all" | Temperament>("all")
  const [selected, setSelected] = useState<AdminRow | null>(null)
  const [pendingDelete, setPendingDelete] = useState<AdminRow | null>(null)

  const getBearerToken = useCallback(async () => {
    if (passcodeToken) return passcodeToken
    if (firebaseUser) return firebaseUser.getIdToken()
    return null
  }, [firebaseUser, passcodeToken])

  useEffect(() => {
    adminStatus()
      .then((result) => {
        setMode(result.mode)
        setGoogleEnabled(result.googleAuth ?? true)
      })
      .catch(() => setMode("disabled"))
  }, [])

  useEffect(() => {
    return onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user)
      setAuthReady(true)
    })
  }, [])

  const isSignedIn = Boolean(passcodeToken || firebaseUser)

  useEffect(() => {
    if (!isSignedIn) return
    let active = true
    getBearerToken()
      .then((token) => {
        if (!token) return null
        return adminList(token)
      })
      .then((result) => {
        if (active && result) setRows(result.participants)
      })
      .catch((caught: unknown) => {
        if (!active) return
        if (passcodeToken) {
          sessionStorage.removeItem(TOKEN_KEY)
          setPasscodeToken("")
        } else if (firebaseUser) {
          void logOut()
        }
        setError(caught instanceof Error ? caught.message : "Sign in again.")
      })
    return () => {
      active = false
    }
  }, [firebaseUser, getBearerToken, isSignedIn, passcodeToken])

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

  async function signInPasscode(event: FormEvent) {
    event.preventDefault()
    setError(null)
    try {
      const result = await adminLogin(passcode)
      sessionStorage.setItem(TOKEN_KEY, result.token)
      setPasscodeToken(result.token)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "That passcode is not right.")
    }
  }

  async function signInGoogle() {
    setError(null)
    setSigningIn(true)
    try {
      await signInWithGoogle()
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not sign in with Google.")
    } finally {
      setSigningIn(false)
    }
  }

  async function lockDashboard() {
    sessionStorage.removeItem(TOKEN_KEY)
    setPasscodeToken("")
    setRows(null)
    setError(null)
    if (firebaseUser) {
      await logOut()
    }
  }

  async function download() {
    const token = await getBearerToken()
    if (!token) return
    try {
      const blob = await adminExport(token)
      const url = URL.createObjectURL(blob)
      const link = document.createElement("a")
      link.href = url
      link.download = "first-love-temperaments.csv"
      link.click()
      URL.revokeObjectURL(url)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The spreadsheet could not be downloaded.")
    }
  }

  async function remove(row: AdminRow) {
    const token = await getBearerToken()
    if (!token) return
    try {
      await adminDelete(token, row.id)
      setRows((current) => (current ?? []).filter((item) => item.id !== row.id))
      setPendingDelete(null)
      setSelected(null)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not remove this person.")
    }
  }

  if (mode === null || !authReady) {
    return <Shell><p className="text-sm text-muted-foreground">Opening the dashboard...</p></Shell>
  }

  if (!isSignedIn) {
    return (
      <Shell>
        <h1 className="font-heading text-3xl">Pastor's dashboard</h1>
        <p className="mt-2 text-sm text-muted-foreground">See who has taken the test, and what came back.</p>
        {googleEnabled ? (
          <div className="mt-6">
            <Button
              type="button"
              data-testid="admin-google-login"
              className="h-11 w-full"
              disabled={signingIn}
              onClick={() => void signInGoogle()}
            >
              {signingIn ? "Signing in..." : "Sign in with Google"}
            </Button>
          </div>
        ) : null}
        {mode === "configured" ? (
          <form className="mt-6" onSubmit={signInPasscode}>
            <label htmlFor="passcode" className="text-sm font-medium">
              {googleEnabled ? "Or enter pastor passcode" : "Passcode"}
            </label>
            <Input
              id="passcode"
              data-testid="admin-passcode"
              type="password"
              value={passcode}
              onChange={(event) => setPasscode(event.target.value)}
              className="mt-1.5 h-12 bg-card px-3"
            />
            <Button data-testid="admin-login" type="submit" variant={googleEnabled ? "outline" : "default"} className="mt-3 h-11 w-full bg-card">
              Open with passcode
            </Button>
          </form>
        ) : null}
        {error ? <p className="mt-3 text-sm text-destructive">{error}</p> : null}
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
        <Button variant="outline" className="bg-card" onClick={() => void lockDashboard()}>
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
