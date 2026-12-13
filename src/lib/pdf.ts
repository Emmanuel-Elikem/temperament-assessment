import { jsPDF } from "jspdf"

import { CHURCH, WHY_IT_MATTERS } from "../data/copy.ts"
import { blendText, PROFILES } from "../data/temperaments.ts"
import type { Result } from "./types.ts"
import { TEMPERAMENTS } from "./types.ts"

function rgb(hex: string): [number, number, number] {
  const value = hex.replace("#", "")
  return [
    Number.parseInt(value.slice(0, 2), 16),
    Number.parseInt(value.slice(2, 4), 16),
    Number.parseInt(value.slice(4, 6), 16),
  ]
}

export function downloadResult(name: string, result: Result) {
  const doc = new jsPDF({ unit: "pt", format: "a4" })
  const margin = 52
  const width = 595.28 - margin * 2
  let y = 58
  const primary = PROFILES[result.primary]
  const secondary = PROFILES[result.secondary]

  function ensure(height: number) {
    if (y + height > 800) {
      doc.addPage()
      y = 58
    }
  }

  function heading(text: string) {
    ensure(32)
    doc.setFont("times", "bold")
    doc.setFontSize(15)
    doc.setTextColor(40, 24, 18)
    doc.text(text, margin, y)
    y += 20
  }

  function body(text: string) {
    doc.setFont("times", "normal")
    doc.setFontSize(11)
    doc.setTextColor(50, 36, 28)
    const lines = doc.splitTextToSize(text, width) as string[]
    ensure(lines.length * 14 + 6)
    doc.text(lines, margin, y)
    y += lines.length * 14 + 8
  }

  doc.setFont("times", "bold")
  doc.setFontSize(11)
  doc.setTextColor(...rgb(primary.color))
  doc.text(`${CHURCH.name.toUpperCase()}  ·  ${CHURCH.place.toUpperCase()}`, margin, y)
  y += 28
  doc.setFontSize(26)
  doc.setTextColor(40, 24, 18)
  doc.text(name, margin, y)
  y += 26
  doc.setFontSize(18)
  doc.text(`${primary.label}, ${primary.nickname}`, margin, y)
  y += 18
  doc.setFont("times", "italic")
  doc.setFontSize(12)
  doc.text(`With ${secondary.label}, ${secondary.nickname}`, margin, y)
  y += 22

  for (const temperament of TEMPERAMENTS) {
    const profile = PROFILES[temperament]
    const percent = Math.round(result.percent[temperament])
    ensure(18)
    doc.setFont("times", "normal")
    doc.setFontSize(10)
    doc.setTextColor(40, 24, 18)
    doc.text(`${profile.label}  ${percent}%`, margin, y)
    doc.setFillColor(230, 220, 208)
    doc.roundedRect(margin + 130, y - 8, width - 130, 8, 3, 3, "F")
    doc.setFillColor(...rgb(profile.color))
    doc.roundedRect(margin + 130, y - 8, Math.max(4, ((width - 130) * percent) / 100), 8, 3, 3, "F")
    y += 16
  }
  y += 8
  body(primary.affirmation)
  body("You are fearfully and wonderfully made. Psalm 139:14")
  heading("What this means")
  body(primary.summary)
  body(blendText(result.primary, result.secondary, result.strong))
  heading("Your strengths, and the trade-off")
  for (const item of primary.strengths) {
    body(`${item.strength} The trade-off: ${item.tradeoff}`)
  }
  heading("Your growth plan")
  for (const step of primary.growth) body(`${step.step} (${step.scripture})`)
  heading("People in the Bible like you")
  for (const figure of primary.figures) {
    body(`${figure.name}. ${figure.who} (${figure.whoRef})`)
    body(`Strength: ${figure.strength}`)
    body(`Struggle: ${figure.struggle} (${figure.struggleRef})`)
    body(`How God used them: ${figure.used} (${figure.usedRef})`)
  }
  heading("How you lead and serve")
  body(primary.ministry)
  for (const tip of primary.withOthers) {
    body(`With a ${PROFILES[tip.temperament].label}: ${tip.tip}`)
  }
  heading(WHY_IT_MATTERS.title)
  for (const paragraph of WHY_IT_MATTERS.paragraphs) body(paragraph)
  body(WHY_IT_MATTERS.verses.join("  ·  "))
  doc.setFont("times", "italic")
  doc.setFontSize(9)
  doc.text("A reflection for ministry, not a clinical assessment.", margin, 820)

  doc.save(`${name.replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "") || "temperament"}-result.pdf`)
}
