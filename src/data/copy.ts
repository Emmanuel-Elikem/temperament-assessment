import type { Temperament } from "../lib/types.ts"
import { PROFILES } from "./temperaments.ts"

export const CHURCH = {
  name: "First Love Church",
  place: "Cape Coast",
  testName: "Leaders' Temperament Test",
}

export const HOOK = {
  headline: "Why do you lead the way you do?",
  body: "Moses, the leader who spoke with God on the mountain, still lost his temper and struck the rock. Peter, the fisherman who jumped out of the boat toward Jesus, often spoke before he thought. Elijah, the prophet who called down fire, ran into the wilderness when he was worn out. God did not throw them away. He worked through the way He had wired them.",
  promise: "In about 6 minutes, discover yours.",
  reassurances: ["28 questions", "About 6 minutes", "No right or wrong answers", "Your progress saves itself"],
  promises: [
    { title: "Your strengths", text: "See the gifts that already show up when you lead." },
    { title: "Your trade-offs", text: "Every strength has a shadow. You will see it kindly." },
    { title: "A way to grow", text: "A few habits, a verse, and people in Scripture who were wired like you." },
  ],
  mystery: [
    { temperament: "sanguine" as const, whisper: "Warm and lively" },
    { temperament: "choleric" as const, whisper: "Bold and direct" },
    { temperament: "melancholic" as const, whisper: "Deep and careful" },
    { temperament: "phlegmatic" as const, whisper: "Calm and steady" },
  ],
  note: "This is a reflection tool for ministry, not a clinical test. It will not tell you your worth. It will help you notice how God wired you, and where you need other people.",
}

export type PeekLine = {
  headline: string
  body: string
  ref: string
}

export const PEEKS: Record<Temperament, PeekLine[]> = {
  sanguine: [
    {
      headline: "Wow. You've got a spark.",
      body: "So far you lean like Peter, the fisherman who jumped out of the boat to walk on water toward Jesus.",
      ref: "Matthew 14:29",
    },
    {
      headline: "People come alive around you.",
      body: "There's a Rebekah in you so far. At the well she ran home, full of news, to tell her whole household.",
      ref: "Genesis 24:28",
    },
    {
      headline: "The joy is not an act.",
      body: "You also carry something of David, who danced before the Lord with everything he had.",
      ref: "2 Samuel 6:14",
    },
  ],
  choleric: [
    {
      headline: "You move when others are still deciding.",
      body: "So far there's a Paul in you. On the Damascus road he asked, 'What do you want me to do?' and then he went and did it.",
      ref: "Acts 9:6",
    },
    {
      headline: "You see the broken wall and start building.",
      body: "Interesting. There's a Nehemiah in you. He heard Jerusalem's walls were down and rallied the people to rebuild them in 52 days.",
      ref: "Nehemiah 6:15",
    },
    {
      headline: "A doer's heart, so far.",
      body: "You lean like Martha, who welcomed Jesus into her house and got the meal on the table.",
      ref: "Luke 10:38",
    },
  ],
  melancholic: [
    {
      headline: "You feel the weight, and you care.",
      body: "So far you carry Moses' depth. At the burning bush he asked, 'Who am I to go?' and he still listened.",
      ref: "Exodus 3:11",
    },
    {
      headline: "A quiet depth is showing.",
      body: "There's an Elijah in you so far. After the fire on the mountain, he sat under a broom tree and told God he was tired.",
      ref: "1 Kings 19:4",
    },
    {
      headline: "You notice what others miss.",
      body: "You lean like Jeremiah, who wept for his people and still spoke the words God gave him.",
      ref: "Jeremiah 9:1",
    },
  ],
  phlegmatic: [
    {
      headline: "A steady peace, so far.",
      body: "You lean like Abraham, who told his nephew Lot, 'Please, let there be no strife between us,' and let Lot choose first.",
      ref: "Genesis 13:8-9",
    },
    {
      headline: "Your calm holds a room.",
      body: "There's a Timothy in you so far. Paul called him his true child in the faith, gentle enough that Paul had to urge him not to hide the gift.",
      ref: "2 Timothy 1:6",
    },
    {
      headline: "You make room for peace.",
      body: "You lean like Isaac, who dug a well, and when people quarreled over it, moved on and dug another.",
      ref: "Genesis 26:22",
    },
  ],
}

export const MIX_HINT: Record<Temperament, string> = {
  sanguine: "Peter's warmth, the disciple who leapt toward Jesus",
  choleric: "Nehemiah's drive, the man who rebuilt a broken wall",
  melancholic: "Moses' depth, the leader who talked with God on the mountain",
  phlegmatic: "Abraham's calm, the man who chose peace with Lot",
}

export function mixPeek(first: Temperament, second: Temperament, checkpoint: number) {
  const openers = [
    "You're a fascinating mix so far.",
    "Two pictures are appearing at once.",
    "A twist. You are not one note.",
  ]
  return {
    headline: openers[checkpoint] ?? openers[0],
    body: `Right now ${PROFILES[first].label} and ${PROFILES[second].label} are almost neck and neck: ${MIX_HINT[first]}, and ${MIX_HINT[second]}. The last stretch will tip the scale.`,
    ref: "No temperament is better. The church needs both.",
  }
}

export const ENCOURAGEMENT = [
  "That's honesty. Keep going.",
  "No prize for speed. Read the next one.",
  "A picture of you is forming.",
  "Leaders who know themselves serve people better.",
  "Stay with it. This is the useful part.",
  "You are doing this carefully. Good.",
]

export function progressCaption(answered: number, total: number) {
  const left = total - answered
  if (left <= 0) return "That's the last one."
  if (left <= 3) return `Last ${left}!`
  if (answered >= 21) return "Almost there."
  if (answered >= 14) return "This is getting personal."
  if (answered >= 7) return "A picture is forming."
  return "Warming up."
}

export const WHY_IT_MATTERS = {
  title: "Why temperament matters",
  paragraphs: [
    "No temperament is the spiritual one. Peter jumped. Moses hesitated. Abraham made peace. Paul drove forward. The Spirit bears the same fruit in all four: love, joy, peace, patience, kindness, goodness, faithfulness, gentleness, and self-control.",
    "A church that is only drivers will bruise people. A church that is only peacemakers will never start the hard thing. You need the spark, the push, the depth, and the calm. That is the body, not a ranking.",
    "The aim is not to become someone else. It is to let the Spirit govern the wiring you already have, and to stand close to leaders who are strong where you are thin.",
  ],
  verses: ["Galatians 5:22-23", "1 Corinthians 12:14-21", "Psalm 139:14"],
}

export const NUDGE = "Take a breath. Read each one. There are no wrong answers."
