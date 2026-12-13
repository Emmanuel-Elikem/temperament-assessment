import { useEffect } from "react"

import { mixPeek, PEEKS } from "@/data/copy.ts"
import { celebrate } from "@/lib/confetti.ts"
import type { PeekLean } from "@/lib/scoring.ts"
import { Button } from "@/components/ui/button"

export function PeekScreen({
  lean,
  checkpoint,
  answered,
  total,
  onContinue,
}: {
  lean: PeekLean
  checkpoint: number
  answered: number
  total: number
  onContinue: () => void
}) {
  const line = lean.kind === "mix" ? mixPeek(lean.first, lean.second, checkpoint) : PEEKS[lean.temperament][checkpoint]

  useEffect(() => {
    celebrate(lean.kind === "mix" ? ["#E0A106", "#D64545", "#3B6FB6", "#2F9E6B"] : ["#7A1F2B", "#E0A106", "#F4E4C4"])
  }, [checkpoint, lean])

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-[#2a160f]/55 p-4 sm:items-center" role="dialog" aria-modal="true">
      <div className="w-full max-w-md rounded-3xl bg-card p-6 shadow-xl">
        <p className="text-xs font-medium tracking-[0.16em] text-primary uppercase">
          {answered} of {total}
        </p>
        <h2 className="font-heading mt-2 text-3xl leading-tight text-balance">{line?.headline}</h2>
        <p className="mt-3 text-sm leading-relaxed text-foreground/80">{line?.body}</p>
        <p className="mt-2 text-xs text-muted-foreground">{line?.ref}</p>
        <div className="mt-5 grid grid-cols-4 gap-1" aria-hidden="true">
          {["#E0A106", "#D64545", "#3B6FB6", "#2F9E6B"].map((color) => (
            <span key={color} className="h-1.5 rounded-full opacity-70 blur-[0.3px]" style={{ background: color }} />
          ))}
        </div>
        <p className="mt-2 text-center text-[0.7rem] text-muted-foreground">A soft picture so far. The ending is still ahead.</p>
        <Button data-testid="peek-continue" className="mt-5 h-11 w-full" onClick={onContinue}>
          Keep going
        </Button>
      </div>
    </div>
  )
}
