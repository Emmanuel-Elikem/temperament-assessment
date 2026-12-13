import type { Temperament } from "../lib/types.ts"

export type Figure = {
  name: string
  who: string
  whoRef: string
  strength: string
  struggle: string
  struggleRef: string
  used: string
  usedRef: string
}

export type TemperamentProfile = {
  id: Temperament
  label: string
  nickname: string
  color: string
  soft: string
  ink: string
  affirmation: string
  summary: string
  strengths: { strength: string; tradeoff: string }[]
  growth: { step: string; scripture: string }[]
  figures: Figure[]
  ministry: string
  withOthers: { temperament: Temperament; tip: string }[]
}

export const PROFILES: Record<Temperament, TemperamentProfile> = {
  sanguine: {
    id: "sanguine",
    label: "Sanguine",
    nickname: "The Inspirer",
    color: "#E0A106",
    soft: "#FFF6DE",
    ink: "#7A5600",
    affirmation: "You were made to bring warmth into a room. People feel lighter when you are there, and that is not an accident.",
    summary:
      "The sanguine leader is outgoing and people-focused. You think out loud, start conversations, and help a church feel like a family. Joy is one of your ministries.",
    strengths: [
      { strength: "You make people feel welcome fast.", tradeoff: "You can miss the quiet person who needed a slower hello." },
      { strength: "You bring hope and energy to tired teams.", tradeoff: "Your excitement can outrun the follow-through." },
      { strength: "You tell the story of what God is doing.", tradeoff: "You may talk past the details that keep the story true." },
      { strength: "You forgive quickly and do not hold a room hostage.", tradeoff: "You can skip the hard conversation that would actually heal something." },
    ],
    growth: [
      { step: "Finish one small thing before you start the next exciting one. Write it down.", scripture: "Let your yes be yes. Matthew 5:37" },
      { step: "After you speak, ask one question and then wait. Let someone else hold the silence.", scripture: "Be quick to hear, slow to speak. James 1:19" },
      { step: "Pair yourself with a careful partner for anything that needs dates, money, or names.", scripture: "Two are better than one. Ecclesiastes 4:9" },
      { step: "When you are tempted to joke past a wound, stay in the room and name it kindly.", scripture: "Speak the truth in love. Ephesians 4:15" },
    ],
    figures: [
      {
        name: "Peter",
        who: "The fisherman who left his nets to follow Jesus, and the first disciple to say out loud, 'You are the Christ.'",
        whoRef: "Matthew 16:16",
        strength: "He was bold, warm, and first to move. He jumped out of the boat to walk toward Jesus.",
        struggle: "He spoke before he thought, and later denied Jesus three times.",
        struggleRef: "Luke 22:54-62",
        used: "After Jesus restored him, he preached at Pentecost and about three thousand people were saved.",
        usedRef: "Acts 2:41",
      },
      {
        name: "Rebekah",
        who: "The woman at the well who ran home to tell her family that Abraham's servant had come.",
        whoRef: "Genesis 24:28",
        strength: "She was quick, generous, and full of words. She offered water for the camels too.",
        struggle: "Later she favored one son and helped him deceive his father.",
        struggleRef: "Genesis 27:5-17",
        used: "God still chose her as the mother of Jacob, through whom the promise continued.",
        usedRef: "Genesis 25:23",
      },
    ],
    ministry: "Put sanguine leaders where people arrive: welcome, youth, visiting the sick with company, and telling testimonies. Give them a partner who loves the checklist.",
    withOthers: [
      { temperament: "choleric", tip: "They will push for a result while you lift the mood. Agree on one outcome before you start, or you will charm the room and leave the task." },
      { temperament: "melancholic", tip: "They need time and depth. Do not fill every silence. Ask what they noticed, then believe them." },
      { temperament: "phlegmatic", tip: "They keep you from burning out. Do not mistake their calm for a lack of care. Invite them in early, not after the plan is already loud." },
    ],
  },
  choleric: {
    id: "choleric",
    label: "Choleric",
    nickname: "The Driver",
    color: "#D64545",
    soft: "#FDECEC",
    ink: "#8E2222",
    affirmation: "You were made to move things that are stuck. When a wall is broken, something in you stands up. God can use that.",
    summary:
      "The choleric leader is outgoing and task-focused. You see what needs to happen, decide, and drive it through. Churches need people who will actually start.",
    strengths: [
      { strength: "You turn a burden into a plan.", tradeoff: "You can run ahead of prayer and of the people who must carry the plan." },
      { strength: "You are honest when something is not working.", tradeoff: "Honesty without warmth feels like a verdict." },
      { strength: "You stay with a hard job until it is done.", tradeoff: "You get impatient with people who need a slower pace." },
      { strength: "You take responsibility when others freeze.", tradeoff: "You may take over work that was meant to grow someone else." },
    ],
    growth: [
      { step: "Before you correct, say what is already good. Then say the one change that matters.", scripture: "A gentle answer turns away wrath. Proverbs 15:1" },
      { step: "Ask 'who else can own this?' before you pick it up yourself.", scripture: "What you have heard, entrust to faithful people. 2 Timothy 2:2" },
      { step: "When you feel the heat rising, wait until tomorrow to send the message.", scripture: "The anger of man does not produce the righteousness of God. James 1:20" },
      { step: "Let a phlegmatic or melancholic friend tell you how the room experienced you.", scripture: "Faithful are the wounds of a friend. Proverbs 27:6" },
    ],
    figures: [
      {
        name: "Paul",
        who: "The man who met Jesus on the Damascus road and asked, 'What do you want me to do?' Then he went and preached.",
        whoRef: "Acts 9:6, 9:20",
        strength: "He was tireless, clear, and willing to suffer for the mission.",
        struggle: "Before Jesus met him, that same drive made him drag believers to prison. Even later, he and Barnabas split sharply over Mark.",
        struggleRef: "Acts 15:37-39",
        used: "He planted churches across the Roman world and wrote much of the New Testament.",
        usedRef: "Acts 13-28",
      },
      {
        name: "Nehemiah",
        who: "The cupbearer who heard Jerusalem's walls were broken, wept, prayed, and then asked the king for leave to rebuild.",
        whoRef: "Nehemiah 1:3-4, 2:5",
        strength: "He organized families, faced mockers, and finished the wall in 52 days.",
        struggle: "His zeal could blaze. He confronted, pulled out hair, and drove out those who broke the Sabbath.",
        struggleRef: "Nehemiah 13:25",
        used: "The city had a wall again, and the people gathered to hear the Law.",
        usedRef: "Nehemiah 6:15, 8:1",
      },
      {
        name: "Martha",
        who: "The sister who welcomed Jesus into her home and got to work on the meal.",
        whoRef: "Luke 10:38",
        strength: "She served. When Lazarus died, she was the one who went out to meet Jesus.",
        struggle: "She grew distracted and sharp: 'Lord, tell my sister to help me.'",
        struggleRef: "Luke 10:40",
        used: "Jesus did not reject her serving. He called her back to the one necessary thing, and she later confessed, 'You are the Christ.'",
        usedRef: "John 11:27",
      },
    ],
    ministry: "Give choleric leaders a clear goal, a deadline, and people to develop, not only tasks to finish. Building projects, outreach pushes, and crisis response fit them. Ask them to report who they raised up, not only what they completed.",
    withOthers: [
      { temperament: "sanguine", tip: "They will win the room you are trying to organize. Let them open, then you land the decision." },
      { temperament: "melancholic", tip: "They see risks you skip. If you call that 'slow,' you will lose the warning that saves the work." },
      { temperament: "phlegmatic", tip: "They will not match your speed, and they should not. They keep the team from breaking. Give them time to answer." },
    ],
  },
  melancholic: {
    id: "melancholic",
    label: "Melancholic",
    nickname: "The Thinker",
    color: "#3B6FB6",
    soft: "#EAF2FB",
    ink: "#1E3F6B",
    affirmation: "You were made to go deep. You notice what others walk past, and you carry people in prayer. That weight is also a gift.",
    summary:
      "The melancholic leader is reserved and task-focused, in the sense that you care whether the work is true and good. You feel deeply, prepare carefully, and would rather do a thing well than do it loudly.",
    strengths: [
      { strength: "You see the flaw before it becomes a wound.", tradeoff: "You can stall a good work by waiting for a perfect one." },
      { strength: "You are loyal and take people's pain seriously.", tradeoff: "You can carry yesterday's hurt into today's meeting." },
      { strength: "You love what is excellent: the song, the sermon, the detail.", tradeoff: "Your standards can shame people who are still learning." },
      { strength: "You pray and think before you commit.", tradeoff: "Silence can look like distance to people who need a word from you." },
    ],
    growth: [
      { step: "Ship a 'good enough' version once a week. Tell a friend the deadline so you cannot hide in preparation.", scripture: "Whatever your hand finds to do, do it with your might. Ecclesiastes 9:10" },
      { step: "When a comment stings, write the story you are telling yourself, then ask if it is the whole truth.", scripture: "Take every thought captive. 2 Corinthians 10:5" },
      { step: "Name one thing that went right before you list what to fix.", scripture: "Whatever is lovely, think about these things. Philippians 4:8" },
      { step: "Tell someone you are struggling before the burden becomes isolation.", scripture: "Elijah, I have had enough. And God sent food and a friend. 1 Kings 19:4-7" },
    ],
    figures: [
      {
        name: "Moses",
        who: "The man who met God at a burning bush and said, 'Who am I to go to Pharaoh?'",
        whoRef: "Exodus 3:11",
        strength: "He carried a whole people, wrote down the Law, and spoke with God face to face.",
        struggle: "He felt inadequate as a speaker, and later, worn out, he struck the rock instead of speaking to it.",
        struggleRef: "Exodus 4:10, Numbers 20:11",
        used: "God still led Israel out of Egypt through him, and called him the most humble man on earth.",
        usedRef: "Numbers 12:3",
      },
      {
        name: "Elijah",
        who: "The prophet who stood alone on Mount Carmel and called down fire, then ran into the wilderness.",
        whoRef: "1 Kings 18:36-19:4",
        strength: "He cared about the truth of worship when a whole nation had drifted.",
        struggle: "After the victory he collapsed: 'It is enough. Take my life.' He thought he was the only one left.",
        struggleRef: "1 Kings 19:4, 19:10",
        used: "God did not scold him first. He fed him, spoke in a low whisper, and gave him Elisha.",
        usedRef: "1 Kings 19:5-16",
      },
      {
        name: "Jeremiah",
        who: "The young prophet who told God, 'I do not know how to speak. I am only a youth.'",
        whoRef: "Jeremiah 1:6",
        strength: "He felt the grief of his people and would not preach a lie to make them comfortable.",
        struggle: "The sorrow was so heavy he wished he had never been born.",
        struggleRef: "Jeremiah 20:14-18",
        used: "God put words in his mouth, and those words still call people back.",
        usedRef: "Jeremiah 1:9",
      },
    ],
    ministry: "Melancholic leaders bless worship, teaching, counselling, and anything where quality and truth matter. Do not measure them only by how fast they talk in a meeting. Ask what they have been praying.",
    withOthers: [
      { temperament: "sanguine", tip: "Their joy is not shallow just because it is loud. Receive it. Then offer the one careful insight you actually have." },
      { temperament: "choleric", tip: "They want a decision. Bring your concern as a clear risk and a suggestion, not a long cloud of worry." },
      { temperament: "phlegmatic", tip: "You both dislike unnecessary noise. You may both avoid conflict. Agree that one of you will say the hard thing." },
    ],
  },
  phlegmatic: {
    id: "phlegmatic",
    label: "Phlegmatic",
    nickname: "The Peacemaker",
    color: "#2F9E6B",
    soft: "#E7F7EF",
    ink: "#146042",
    affirmation: "You were made to be a steady place. People rest around you. In a loud church, that calm is a form of leadership.",
    summary:
      "The phlegmatic leader is reserved and people-focused. You do not need the spotlight. You keep relationships, stay under pressure, and help a team last longer than a single burst of energy.",
    strengths: [
      { strength: "You lower the temperature in a tense room.", tradeoff: "You may keep a false peace by never naming the problem." },
      { strength: "You are patient with people who are hard to love.", tradeoff: "You can let a harmful pattern continue because confronting it feels rude." },
      { strength: "You are consistent. People know what they will get.", tradeoff: "You can resist a needed change because the old way is comfortable." },
      { strength: "You listen without making the moment about you.", tradeoff: "People may not know what you actually think, and then guess." },
    ],
    growth: [
      { step: "Once a week, say the true thing you have been smoothing over. Kind, short, and specific.", scripture: "Open your mouth for the mute. Proverbs 31:8" },
      { step: "When you are asked to lead, answer with a yes or a no, not a slow fade.", scripture: "Stir up the gift of God which is in you. 2 Timothy 1:6" },
      { step: "Pick one change you have been postponing and do the first ten minutes of it today.", scripture: "The sluggard says, there is a lion outside. Proverbs 22:13" },
      { step: "Let a choleric friend set a date with you, and keep it.", scripture: "Whoever is faithful in little is faithful in much. Luke 16:10" },
    ],
    figures: [
      {
        name: "Abraham",
        who: "The man God called to leave his country, who later told his nephew Lot, 'Please, let there be no strife between us.'",
        whoRef: "Genesis 12:1, 13:8",
        strength: "He was willing to let Lot choose the better land so the family would stay at peace. He also pleaded with God for a city.",
        struggle: "When he was afraid, he said Sarah was his sister, twice, to protect himself.",
        struggleRef: "Genesis 12:13, 20:2",
        used: "God called him a friend, and through him every family of the earth is blessed.",
        usedRef: "James 2:23, Genesis 12:3",
      },
      {
        name: "Timothy",
        who: "Paul's younger partner, whom Paul called 'my true child in the faith.'",
        whoRef: "1 Timothy 1:2",
        strength: "He was sincere, trusted, and gentle enough to send into difficult churches.",
        struggle: "He held back. Paul had to urge him not to let anyone despise his youth, and to stir up the gift.",
        struggleRef: "1 Timothy 4:12, 2 Timothy 1:6-7",
        used: "He carried Paul's work into churches the apostle could not reach, including Ephesus.",
        usedRef: "1 Timothy 1:3",
      },
      {
        name: "Isaac",
        who: "Abraham's son, who dug wells in the land and kept moving when people quarreled over them.",
        whoRef: "Genesis 26:18-22",
        strength: "He chose peace over a fight. He named the last well Rehoboth: 'The Lord has made room for us.'",
        struggle: "He was quiet in the story. He also favored Esau, and the rivalry in his house grew while he stayed in the background.",
        struggleRef: "Genesis 25:28",
        used: "God repeated the promise to him: 'I am with you.' The covenant did not skip the quiet son.",
        usedRef: "Genesis 26:24",
      },
    ],
    ministry: "Phlegmatic leaders are a gift in pastoral care, hosting, administration that must not be dramatic, and any team that has been running hot. Ask them to speak in the meeting, or their wisdom stays in the parking lot.",
    withOthers: [
      { temperament: "sanguine", tip: "Enjoy their warmth, and tell them the one practical thing you need. They will not guess it." },
      { temperament: "choleric", tip: "Their speed is not an attack on you. Give them a decision date so they do not fill your silence with their own plan." },
      { temperament: "melancholic", tip: "You both listen well. Make sure somebody still moves the idea into a next step." },
    ],
  },
}

export const BLENDS: Record<string, string> = {
  "sanguine-choleric": "You inspire a room and then you actually push the work forward. Watch that charm and drive do not leave quieter people behind.",
  "sanguine-melancholic": "You are warm in public and deep in private. The joy is real, and so is the ache. Let both belong.",
  "sanguine-phlegmatic": "You are easy to be with: fun, and not in a hurry to control the room. Make sure someone, sometimes you, still picks a direction.",
  "choleric-sanguine": "You lead from the front and people like following you. Slow down enough to hear the cost of your pace.",
  "choleric-melancholic": "You want it done, and you want it done right. That pairing builds strong work and can also exhaust a team. Leave room for grace.",
  "choleric-phlegmatic": "You are decisive, but you do not enjoy needless conflict. Use that mix to correct people without crushing them.",
  "melancholic-sanguine": "You feel deeply and can still light up a room. Do not hide the thoughtful part just to keep things pleasant.",
  "melancholic-choleric": "You see what is wrong and you have the will to fix it. Say the hard thing with a soft voice.",
  "melancholic-phlegmatic": "You are quiet, loyal, and careful. Your risk is staying in the thinking too long. Choose a small next step and take it.",
  "phlegmatic-sanguine": "You keep the peace and you still enjoy people. You can hold a team together. Do not disappear inside that role.",
  "phlegmatic-choleric": "You are calmer than most drivers, but you can move when it matters. Trust that your steady push is leadership.",
  "phlegmatic-melancholic": "You are gentle and thoughtful, a safe place for hurting people. Practice saying what you see, not only holding it.",
}

export function blendKey(primary: Temperament, secondary: Temperament) {
  return `${primary}-${secondary}`
}

export function blendText(primary: Temperament, secondary: Temperament, strong: boolean) {
  const line = BLENDS[blendKey(primary, secondary)] ?? ""
  if (!strong) return line
  return `This is a strong ${PROFILES[primary].label} shape, with a lighter touch of ${PROFILES[secondary].label}. ${line}`
}
