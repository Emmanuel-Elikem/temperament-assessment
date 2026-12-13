import type { ReactNode } from "react"
import { Link } from "react-router"

import { CHURCH } from "@/data/copy.ts"

export function Shell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-dvh bg-[radial-gradient(ellipse_at_top,#fff8ec_0%,#f3ecdf_48%,#eadcc8_100%)] text-foreground">
      <header className="mx-auto flex w-full max-w-lg items-center justify-between px-5 py-4">
        <Link to="/" className="min-w-0">
          <p className="text-[0.68rem] font-medium tracking-[0.22em] text-primary uppercase">{CHURCH.name}</p>
          <p className="font-heading text-sm text-foreground/80">{CHURCH.place}</p>
        </Link>
        <Link to="/admin" className="text-xs font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
          Pastor
        </Link>
      </header>
      <main className="mx-auto w-full max-w-lg px-5 pb-16">{children}</main>
    </div>
  )
}
