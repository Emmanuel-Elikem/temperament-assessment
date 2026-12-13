function hexToRgb(hex: string) {
  const value = hex.replace("#", "")
  return [0, 2, 4].map((start) => Number.parseInt(value.slice(start, start + 2), 16))
}

function mix(left: string, right: string, amount: number) {
  const a = hexToRgb(left)
  const b = hexToRgb(right)
  const color = a.map((channel, index) => Math.round(channel + ((b[index] ?? channel) - channel) * amount))
  return `rgb(${color.join(", ")})`
}

export function ColorSlider({
  value,
  onChange,
  leftLabel,
  rightLabel,
  leftColor,
  rightColor,
}: {
  value: number
  onChange: (value: number) => void
  leftLabel: string
  rightLabel: string
  leftColor: string
  rightColor: string
}) {
  const thumb = mix(leftColor, rightColor, value / 100)
  return (
    <div className="space-y-4">
      <div className="flex items-end justify-between gap-4 text-sm leading-snug">
        <span className="max-w-[46%] font-medium" style={{ color: leftColor }}>
          {leftLabel}
        </span>
        <span className="max-w-[46%] text-right font-medium" style={{ color: rightColor }}>
          {rightLabel}
        </span>
      </div>
      <input
        data-testid="slider"
        type="range"
        min={0}
        max={100}
        value={value}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={value}
        aria-label={`${leftLabel} to ${rightLabel}`}
        onChange={(event) => onChange(Number(event.target.value))}
        className="temperament-range w-full"
        style={{ ["--track" as string]: `linear-gradient(90deg, ${leftColor}, ${rightColor})`, ["--thumb" as string]: thumb }}
      />
      <p className="text-center text-xs text-muted-foreground">
        {value < 35 ? `Closer to “${leftLabel}”` : value > 65 ? `Closer to “${rightLabel}”` : "Somewhere in the middle"}
      </p>
    </div>
  )
}
