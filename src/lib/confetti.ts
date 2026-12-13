import confetti from "canvas-confetti"

export function celebrate(colors: string[]) {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
  void confetti({
    particleCount: 90,
    spread: 70,
    startVelocity: 32,
    origin: { y: 0.62 },
    colors,
    disableForReducedMotion: true,
  })
}
