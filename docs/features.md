# Tenali: features

[← Back to the README](../README.md)

## 🧠 Pedagogical Features: Progressive & Interactive Learning

### The Problem

Students may rush through theoretical content to reach quizzes, while
text-heavy learning can be less engaging for younger learners.

### Our Solution

Tenali combines **Progressive Disclosure** with a child-friendly
**"Learn by Playing"** approach:

**Understand → Interact → Discover → Practice → Test**

### 1. Progressive Disclosure

Learning content is revealed step-by-step to reduce cognitive overload
and encourage focused learning. In the enhanced **Angles** module,
students progress through:

1. What Is an Angle?
2. Types of Angles
3. Find 90° Challenge
4. Rules & Examples
5. Angle Detective
6. Completion & Test

### 2. Interactive Learning

Instead of relying only on text, students actively explore concepts through:

- 🖐️ Draggable angle visualization
- 📐 Angle-type discovery
- 🎯 90° challenge
- 🔍 Real-world Angle Detective activity

### 3. Learn → Test Gateway

The learning flow connects directly to the existing assessment:

**Learn → Explore → Practice → Complete → Test**

The existing quiz logic remains unchanged.

### 4. Child-Friendly Design

The experience uses simple explanations, interactive SVG visuals,
large touch targets, rounded cards, and subtle feedback to make
mathematical concepts easier and more engaging for young learners.

### 5. Data-Driven Architecture

Learning content remains separated from UI logic:

```text
Learning JSON → learnContent.js → Learning Page → Interactive Components
```

---

## 🎯 User Workflow

A learner goes through **four simple stages** every time they play:

### 1️⃣ Open → 2️⃣ Pick → 3️⃣ Play → 4️⃣ Earn

```
┌──────────┐    ┌──────────┐    ┌──────────┐    ┌──────────┐
│ 🌐 Open  │───▶│ 📐 Pick  │───▶│ ▶️ Play  │───▶│ 🏆 Earn  │
│tenali.fun│    │  topic   │    │ 20 Qs    │    │+ badge   │
└──────────┘    └──────────┘    └──────────┘    └──────────┘
```

**That's it.** Everything else — login, difficulty, scoring, badges — happens automatically inside the **Play** box.

---

### 📋 What's inside each stage

#### 1️⃣ Open `tenali.fun`
- Lands on the **home grid** — 90+ colorful topic cards (blue = arithmetic, green = geometry, purple = algebra, orange = games)
- **Optional login** with JWT — guest mode works fully without an account
- Filter by search or browse the guided journey

#### 2️⃣ Pick a topic
Choose any of these modes from the home grid:

| Mode | What you do |
|------|-------------|
| 🎯 **Goal Practice** | Hit a target score on a chosen topic |
| ⚔️ **Battle Arena** | Live 1-vs-1 fastest-finger duel (Socket.IO) |
| 🔍 **Detective Agency** | Solve story-driven math mysteries |
| 🧩 **Math Riddles** | Find the hidden rule in a puzzle |
| 📚 **Guided Journey** | Linear curriculum — unlock the next concept only after mastering the current one |
| 🎲 **Random Mix** | Quiz that adapts to your weakest topics |
| 🛠️ **Custom Lesson** | Hand-pick topics and question counts |

#### 3️⃣ Play — 20 adaptive questions
- ✅ **Correct** → score goes **up** (+0.15 to +0.5)
- ❌ **Wrong** → score goes **down** (−0.4 to −0.6)
- 💡 **Tap "Solve"** at any time for a step-by-step explanation
- 📈 **Difficulty auto-adjusts** with every answer: `easy → medium → hard → extrahard`

#### 4️⃣ Earn rewards
- 🏆 **Results screen** — coins, XP, streak
- 🥇 **Badge** — bronze → silver → gold per topic
- 📊 **Progress saved** — persisted in MongoDB for next time
- ➡️ **Loop** — pick another topic and play again

---

## 🚀 Features in Depth

### 🧮 1. Adaptive Difficulty Engine
Each quiz instance maintains a float `adaptScore` (0 – 3). Correct answers add **+0.15 to +0.5**; wrong answers subtract **−0.4 to −0.6**. The score maps to bands `easy → medium → hard → extrahard`, which drives the `difficulty` query parameter for every new question.

### ⚔️ 2. Live Battle Arena
`BattleApp.jsx` delivers real-time multiplayer using **Socket.IO**. Two players see the same question; the first correct answer wins the round. Streak-based matchmaking.

### 🔍 3. Detective Agency
`detective-app.jsx` ships story-driven mystery puzzles — each case is a chain of math clues, solving one unlocks the next.

### 📐 4. Concept Playgrounds
A five-stage conceptual loop that fronts a topic's drill. Two skills ship today:

| Tile | Mode key | Stages |
|---|---|---|
| Quadratics: Concept Lab | `qformula-concept` | Predict → Derivation → Guided → Independent → Review |
| Sim. Equations: Concept Lab | `simul-concept` | Predict → Grid → Precision → Elimination → Cases |

Both are login-gated and reached from the home grid; the existing `qformula` and
`simul` drill tiles are unchanged and still go straight to the quiz. Finishing the
stages lands on a completion screen offering **Free Practice**, which opens that
topic's normal quiz.

**API** (all routes require a Bearer token; the learner is the JWT `sub`, never a
request parameter):

| Route | Purpose |
|---|---|
| `GET /api/concept-session/:skillId/state` | Current stage, grounding score, review schedule, mastery |
| `POST /api/concept-session/:skillId/session` | Persist a completed stage |
| `POST /api/concept-session/:skillId/review/start` | Begin a due spaced review |
| `POST /api/concept-playgrounds/attempt` | Playground struggle telemetry |

**Persistence.** `SkillMasteryState` holds per-learner progress; `QformulaConceptSession`
and `SimulConceptSession` hold each completed run; `ConceptPlayAttempt` holds telemetry.

Two fields on `SkillMasteryState` are deliberately separate and must stay that way:
`currentStage` is progress through the stage flow, `conceptReviewRung` is position on
the spaced-repetition ladder.

**Mastery is server-authoritative.** A completed stage is reported to
`lil/processAttempt`, the same pipeline every topic quiz uses, so Concept Playgrounds
is not a separate mastery model. The client renders the mastery value the server
returns and computes none of its own.

### 📚 5. Guided Learning Journey
Linear curriculum with concept checkpoints. Completing one unlocks the next. Server enforces progression via `UserTopicProgress` (locked → blue → bronze → silver → gold).

### 💡 6. Solve-for-Explanation Middleware
Wrap any `POST *-api/check` call with `{ solve: true }` and the server returns a step-by-step walkthrough from `generateExplanation()` — covers 50+ puzzle types.

### 🧠 7. Spaced Repetition
`lib/spacingLadder.js` schedules Concept Playground reviews on a `[1, 3, 7, 14, 30]`-day
ladder. A review that is passed moves the learner one rung up, a failed one moves them
one rung down, and the next review is scheduled that many days out.

This is **not** BKT-driven. `lib/bkt.js` exists but is not yet wired into the session
flow; see issue #289.

### 🛡️ 8. Proctoring System
Optional exam-mode supervision with webcam + face-api.js emotion detection, focus / tab-switch event logging, and an admin-only `/api/proctor/sessions` dashboard.

### 🏆 9. Gamification
Coins for every correct answer, XP & streak tracking, pinned badges, and album-style **Collections**.

### 🎲 10. Random Mix & Custom Lesson
Random Mix pulls a question from your weakest areas. Custom Lesson lets you pick exactly which topics appear and how many of each.

### 🔤 11. Vocabulary Trainer (bonus)
**7,662** curated vocab words with definitions and contextual clues, served from `vocab/questions/`. Secondary feature — for breaks between math practice.

### 🌍 12. GK Quiz Bank (bonus)
**991** General Knowledge questions across geography, history, science, sports and culture. Secondary feature — for variety between math sessions.

### 📊 13. Progress & Profile
Per-topic mastery, public badge board, collection completion.

### 🛠️ 14. Multi-language Code Playground
Run code in **50+ languages** via `/api/playground2/run`.

### 🎨 15. 10+ Custom React Apps
`LcmHcfApp`, `LinearAlgebraApp` (56 missions × 6 modules), `GeometryApp`, `ProbLabApp`, `PythagLabApp`, `BearingsLabApp`, `NetBuilderApp`, `ShapeSlicer3D`, `ShapeTranslatorApp`, `ScribbleGuessApp`, `Curiosity.jsx`, `SudokuApp`, `VisualMathLabRedux`, `PlaygroundApp`, `LocalCompilerApp`.

### 🌐 16. i18n & RTL Support
Built-in locale switching (`/src/locales`) for multi-language classrooms.

### ♿ 17. Accessibility
Keyboard navigation, ARIA roles, reduced-motion friendly animations.

### 🔒 18. Security
JWT auth with **fail-fast** in production, `express-rate-limit`, CORS allowlist, bcrypt password hashing, env-sourced seed users.

---

## 🛠️ The Puzzle Types

> Every puzzle has the same two-route contract: `GET /<type>-api/question` and `POST /<type>-api/check`. To fetch a step-by-step explanation, set `{ solve: true }` in the POST body.

<details>
<summary><b>➕ Arithmetic & Number (20 types)</b></summary>

| | Type | Endpoint |
|:-:|-------|----------|
| 1 | Addition | `/addition-api` |
| 2 | Column Addition | `/column-addition-api` |
| 3 | Column Subtraction | `/column-subtraction-api` |
| 4 | Column Multiplication | `/column-multiplication-api` |
| 5 | Column Division | `/column-division-api` |
| 6 | Multiplication Tables | `/multiply-api` |
| 7 | Decimals | `/decimals-api` |
| 8 | Gym Decimals (MCQ) | `/gymdecimals-api` |
| 9 | Fractions | `/fractionadd-api` |
| 10 | Fractions-Add Gym (MCQ) | `/fracaddgym-api` |
| 11 | Basic Arithmetic | `/basicarith-api` |
| 12 | Indices | `/indices-api` |
| 13 | Indices Gym (MCQ) | `/indicesgym-api` |
| 14 | Surds | `/surds-api` |
| 15 | Sequences | `/sequences-api` |
| 16 | Ratio & Proportion | `/ratio-api` |
| 17 | Percentages | `/percent-api` |
| 18 | Profit & Loss | `/profitloss-api` |
| 19 | Banking (RD) | `/banking-api` |
| 20 | GST | `/gst-api` |

</details>

<details>
<summary><b>💰 Commerce & Statistics (8 types)</b></summary>

| | Type | Endpoint |
|:-:|-------|----------|
| 21 | Shares & Dividends | `/shares-api` |
| 22 | Rounding | `/rounding-api` |
| 23 | Standard Form | `/stdform-api` |
| 24 | Speed, Distance, Time | `/sdt-api` |
| 25 | Number Bases | `/bases-api` |
| 26 | HCF & LCM | `/hcflcm-api` |
| 27 | Prime Factors | `/primefactor-api` |
| 28 | Bounds | `/bounds-api` |

</details>

<details>
<summary><b>📐 Algebra (14 types)</b></summary>

| | Type | Endpoint |
|:-:|-------|----------|
| 29 | Variation | `/variation-api` |
| 30 | Linear Equations (one var) | `/lineareq-api` |
| 31 | Line Equations (m, c) | `/lineq-api` |
| 32 | Linear Equations Gym (MCQ) | `/lineqgym-api` |
| 33 | Simultaneous Equations | `/simul-api` |
| 34 | Quadratic Evaluation | `/quadratic-api` |
| 35 | Quadratic Formula | `/qformula-api` |
| 36 | Polynomial Multiplication | `/polymul-api` |
| 37 | Polynomial Factorisation | `/polyfactor-api` |
| 38 | Polynomials Gym (MCQ) | `/polygym-api` |
| 39 | Remainder Theorem | `/remfactor-api` |
| 40 | Binomial Theorem | `/binomial-api` |
| 41 | Functions Evaluation | `/funceval-api` |
| 42 | Functions Gym (MCQ) | `/funcgym-api` |

</details>

<details>
<summary><b>📊 Geometry & Trig (14 types)</b></summary>

| | Type | Endpoint |
|:-:|-------|----------|
| 43 | Trig (SOH-CAH-TOA) | `/trig-api` |
| 44 | Inverse Trig | `/invtrig-api` |
| 45 | Circular Measure | `/circmeasure-api` |
| 46 | Inequalities | `/ineq-api` |
| 47 | Coordinate Geometry | `/coordgeom-api` |
| 48 | Section Formula | `/section-api` |
| 49 | Linear Programming | `/linprog-api` |
| 50 | Probability | `/prob-api` |
| 51 | Permutations & Combinations | `/permcomb-api` |
| 52 | Statistics | `/stats-api` |
| 53 | Sets | `/sets-api` |
| 54 | Bearings | `/bearings-api` |
| 55 | Matrices | `/matrix-api` |
| 56 | Linear Algebra (56 missions) | `/linearalgebra-api` |

</details>

<details>
<summary><b>🧮 Linear Algebra & Vectors (6 types)</b></summary>

| | Type | Endpoint |
|:-:|-------|----------|
| 57 | LA Mission Quiz | `/la-mission-quiz-api` |
| 58 | Vectors | `/vectors-api` |
| 59 | Dot Products | `/dotprod-api` |
| 60 | Dot Products Gym (MCQ) | `/dotprodgym-api` |
| 61 | Transformations | `/transform-api` |
| 62 | Mensuration | `/mensur-api` |

</details>

<details>
<summary><b>🎯 Calculus, Puzzles & Games (31 types)</b></summary>

| | Type | Endpoint |
|:-:|-------|----------|
| 63 | Pythagoras' Theorem | `/pythag-api` |
| 64 | Heron's Formula | `/heron-api` |
| 65 | Circle Theorems | `/circleth-api` |
| 66 | Logarithms | `/log-api` |
| 67 | Differentiation | `/diff-api` |
| 68 | Differential Equations | `/diffeq-api` |
| 69 | Integration | `/integ-api` |
| 70 | Limits | `/limits-api` |
| 71 | Conic Sections | `/conics-api` |
| 72 | Complex Numbers | `/complex-api` |
| 73 | Angles | `/angles-api` |
| 74 | Triangles | `/triangles-api` |
| 75 | Polygons | `/polygons-api` |
| 76 | Congruence | `/congruence-api` |
| 77 | Similarity | `/similarity-api` |
| 78 | Visual Math | `/visual-math-api` |
| 79 | Conceptual | `/conceptual-api` |
| 80 | Vocabulary (7,662 words) | `/vocab-api` |
| 81 | GK (991 questions) | `/gk-api` |
| 82 | Tatsavit | `/tatsavit-api` |
| 83 | Sudoku | `/sudoku-api` |
| 84 | Transfer scenarios | `/transfer-api` |
| 85 | Darts | `/darts-api` |
| 86 | Riddles | `/riddle-api` |
| 87 | Square Root | `/sqrt-api` |
| 88 | Squaring | `/squaring-api` |
| 89 | Curiosity | `/curiosity-api` |
| 90 | Contrast | `/contrast-api` |
| 91 | Matrix Mystics | `/matrixmystics-api` |
| 92 | Treasure Hunt | `/treasurehunt-api` |
| 93 | Word Creator | `/wordcreator-api` |

</details>

> **Frontend proxy:** every `*-api` is forwarded from Vite (port `5173`) → Express (port `4000`) — see `client/vite.config.js`.
