# Contributor Onboarding — Tanishka Sharma

- **Contributor:** Tanishka Sharma (`@Tanishkaasharmaa`)
- **Co-Contributor:** Kratika Varshney (`@Kratikavarshney-16`)
- **Target Repository:** `vicharanashala/tenali` (`main` branch)
- **Primary Feature Contribution:** Read Tenali's Mind (PR #595, follow-up to #101 / #371 — not merged yet)
- **Onboarding PR / Tracking Issue:** PR #604 / Issue #605

## 1. What is Tenali?

Tenali is an open-source adaptive mathematics learning platform built around interactive puzzles, conceptual labs, multiplayer duels, and step-by-step explanations. Named after Tenali Raman—a scholar remembered for wit and logical reasoning—the platform aims to move learners past static worksheets and rote memorization.

It primarily serves K–12 students looking for engaging, self-paced math practice, educators who want structured curriculum coverage from basic arithmetic through linear algebra and calculus, and student developers contributing to a full-stack ed-tech codebase. Instead of repeating fixed problem sets, most math questions are generated algorithmically on the fly with difficulty adjusting automatically to each learner's performance, while supplementary modules draw from curated question banks.

## 2. What Do I Understand by Tenali (as a System)?

As a full-stack system, Tenali serves three groups: students (playing as guests or with JWT-authenticated accounts), educators/admins (monitoring optional proctored sessions and curriculum progress), and open-source contributors/maintainers (building modular puzzles and shipping releases).

The core architecture centers on a single Node.js/Express server (`server/index.js`, 3,248 lines on `main`) and a React 19 + Vite 8 frontend (`client/`). The main entities and flows fit together as follows:

- **Home & Discovery Layer (`main`):** The frontend reads tile metadata from `client/src/features/tiles.js` (`TILES` and `FEATURED_TILES`) to render the home grid and route learners into topic quizzes, concept labs, games, or multiplayer modes.
- **Question → Check → Explain Loop (`main`):** Nearly every puzzle topic follows a consistent contract: the client fetches a question via `GET /<type>-api/question` at the learner's current difficulty tier, submits an answer via `POST /<type>-api/check`, and can request a step-by-step walkthrough by sending `{ solve: true }` in the POST body.
- **Adaptive Difficulty & Progress (`main`):** Each quiz adjusts difficulty dynamically based on recent accuracy. When MongoDB is connected, progress, streaks, topic milestones, and user stats persist through Mongoose models (`User`, `Progress`, `UserStats`, `UserTopicProgress`, etc.). *Note: `MindReaderAnalytic` is only in #595, not merged yet.*
- **Real-Time & Auxiliary Modes (`main`):** Alongside standard quizzes, the system runs a Socket.IO-powered 1-vs-1 Battle Arena (`BattleApp.jsx`), an optional webcam/focus-event Proctoring System, and a multi-language Code Playground (`PlaygroundApp.jsx`). *Note: Read Tenali's Mind (`MindReaderApp.jsx`, `MindReaderApp2.jsx`) is only in #595, not merged yet.*
- **Deployment Topology (`main`):** Contributor PRs merge into `main`, which deploys automatically to `tenali.fun/summership/`. The bare root domain (`tenali.fun/`) is served separately from the `tenali-root` branch after maintainer syncs.

## 3. Current State of the Repository — What Is on `main` vs. #595

### Tech Stack (Exact from `package.json`)

- **Frontend (`client/package.json` v1.1.0, ESM):**
  - `react` ^19.2.4, `react-dom` ^19.2.4, `vite` ^8.0.0, `@vitejs/plugin-react` ^6.0.0
  - **UI & Visuals:** `framer-motion` ^12.42.2, `lucide-react` ^1.23.0, `canvas-confetti` ^1.9.4, `three` ^0.185.1, `@react-three/fiber` ^9.6.1, `@react-three/drei` ^10.7.7, `chart.js` ^4.5.1, `react-chartjs-2` ^5.3.1, `mafs` ^0.21.0 (`katex` override 0.19.1)
  - **Math, Networking & CV:** `mathjs` ^15.2.0, `axios` ^1.13.6, `socket.io-client` ^4.8.3, `face-api.js` ^0.22.2
  - **Tooling & Testing:** `eslint` ^9.39.4, `eslint-plugin-react-hooks` ^7.0.1, `eslint-plugin-react-refresh` ^0.5.2, `vitest` ^5.0.2, `jsdom` ^29.1.1, `@testing-library/react` ^16.3.3, `@testing-library/dom` ^10.4.2, `@testing-library/jest-dom` ^7.0.1, `@testing-library/user-event` ^14.6.7
- **Backend (`server/package.json` `aryabhata-server` v1.0.0, CommonJS, `node >=24.22.1 <27`):**
  - `express` ^5.1.0, `mongoose` ^9.6.1, `socket.io` ^4.8.3, `bcryptjs` ^3.0.3, `cors` ^2.8.5, `express-rate-limit` ^8.6.1, `http-proxy-middleware` ^3.0.5, `jsonwebtoken` ^9.0.3, `mathjs` ^15.2.0 (`proxy-addr` override ^2.0.8)
  - **Testing:** `vitest` ^4.1.10, `supertest` ^7.2.2

### Currently on `main`

- **Backend route split:** `server/routes/` organizes puzzle APIs into 19 modular route files (`advanced.js`, `algebra.js`, `arithmetic.js`, `calculus.js`, `contrast.js`, `darts.js`, `financial.js`, `geometry.js`, `la-mission-quiz.js`, `matrixmystics.js`, `misc.js`, `review.js`, `riddle.js`, `stats.js`, `sudoku.js`, `transfer.js`, `trig.js`, `visual-math.js`, `wordCreator.js`). `server/index.js` is **3,248 lines** on `main`.
- **Frontend tile registry (`client/src/features/tiles.js`):** **93 entries** in `TILES` (86 visible top-level tiles, **7 folded** into parents via `foldInto`) plus **6** `FEATURED_TILES`.
- **Remaining monolith:** `client/src/App.jsx` is **68,514 lines** on `main` and continues to house `modeMap` and many inline quiz components.
- **Core features in place:** Authentication (`server/auth.js`), Battle Arena (`BattleApp.jsx`), adaptive difficulty / BKT scaffolding (`server/lib/bkt.js`), Playground (`PlaygroundApp.jsx`), Learning Journey endpoints, and Proctoring/emotion telemetry (`client/src/proctor/`).

### Only in #595 (Not Merged Yet)

- `MindReaderApp.jsx` (1,412 lines), `MindReaderApp2.jsx` (1,884 lines), `ScratchCardModal.jsx` (340 lines), `audioContext.js` (240 lines), and `MindReader2.css`.
- 14 inline Mind Reader / Reverse Mind Reader endpoints and `MindReaderAnalytic` model in `server/index.js` (bringing it from 3,248 lines on `main` to 4,413 lines on `#595`).
- The 94th tile entry (`mindreader`) in `client/src/features/tiles.js` (bringing `TILES` from 93 on `main` to 94 on `#595`).
- Curriculum data in `server/data/`: 7 worlds (`worlds.json`), 84 levels (`levels.json`), and **420 concepts** (`concepts.json`).
- Standalone Mind Reader server test suite: `server/__tests__/mindreader.test.js` (8 tests).

## 4. Gaps Observed in the Code

### Gaps on `main`

1. **Monolithic `client/src/App.jsx` with no code splitting (on `main`)**
   - **Where:** `client/src/App.jsx` (68,514 lines on `main`; 0 uses of `React.lazy`, `lazy(`, or `Suspense`).
   - **What:** Nearly every quiz and feature component is statically imported or defined inline in one file.
   - **Why it matters:** Increases initial bundle size, slows local tooling/linting, and causes frequent merge conflicts across unrelated PRs.

2. **Inconsistent browser history handling (`pushState` vs. `replaceState`) (on `main`; line numbers below are from #595)**
   - **Where:** In `client/src/App.jsx` (#595: `pushState` at L42186; `replaceState` at L42191, L42195, L44717, L45164, L45183, L45185, L45250, L45252).
   - **What:** Mode transitions push a new history entry, while several puzzles/home transitions overwrite the entry with `replaceState`.
   - **Why it matters:** Browser Back/Forward behavior becomes inconsistent and can skip intermediate views.

### Gaps Only in #595 (Not Merged Yet)

3. **Circular dependency between `MindReaderApp.jsx` and `App.jsx` (only in #595, not merged yet)**
   - **Where:** `client/src/MindReaderApp.jsx:L2` imports `{ API, authGetToken, QuizLayout }` from `./App`, while `client/src/App.jsx:L98` imports `{ MindReaderApp }` from `./MindReaderApp`.
   - **Why it matters:** Works at runtime because bindings are accessed during function execution, but future refactors or isolated unit tests risk temporal dead zone (TDZ) errors.

4. **Inline Mind Reader routes and volatile in-memory sessions in `server/index.js` (only in #595, not merged yet)**
   - **Where:** `server/index.js:L1134–L2292` (`inMemoryProfiles` at L1173, `guessMindSessions` at L1457, `reverseSessions` at L1488).
   - **Why it matters:** All 14 endpoints (~1,158 lines) remain inline instead of in `server/routes/`, and active sessions live only in process memory (dropped on restart).

5. **No automated client tests for Mind Reader (only in #595, not merged yet)**
   - **Where:** `client/` (0 Mind Reader test files among the 19 client test files).
   - **Why it matters:** Core UI flows (5-round clue stepping, hint decrement, scratch-card reset, star computation) lack Vitest / React Testing Library coverage.

6. **Remaining `react-hooks/exhaustive-deps` warnings (only in #595, not merged yet)**
   - **Where:** `client/src/MindReaderApp.jsx:362:6` (missing `cinematicStep`) and `client/src/MindReaderApp2.jsx:386:6` (missing `loadWorldsAndProgress`).
   - **Why it matters:** Stale closures can cause subtle UI desyncs across phase transitions.

7. **Silent fallback to in-memory profiles on MongoDB disconnect (only in #595, not merged yet)**
   - **Where:** `server/index.js:L1176–L1208` (`getOptionalUser`).
   - **Why it matters:** Helpful for local zero-DB dev, but in production a transient disconnect could silently discard progress updates without surfacing a degraded-mode warning.

## 5. Ideas for the Project

### For `main`

1. **Adopt incremental `React.lazy` code splitting in `App.jsx` (Gap #1 — `main`):** Wrap already-extracted feature components in `React.lazy` + `<Suspense>` inside `client/src/App.jsx` to shrink the initial bundle and ease merge conflicts.
2. **Centralize navigation state in `client/src/lib/router.js` (Gap #2 — `main`):** Replace scattered `pushState`/`replaceState` calls in `App.jsx` with a single navigation helper and `popstate` listener so Back/Forward stays predictable.

### Follow-ups for #595 (Once Merged)

3. **Extract shared client helpers to break the circular import (Gap #3 — only in #595, not merged yet):** Move `API`, `authGetToken`, and `QuizLayout` out of `App.jsx` into `client/src/lib/api.js` and `client/src/components/QuizLayout.jsx`, re-exporting temporarily from `App.jsx` for backward compatibility.
4. **Move Mind Reader routes to `server/routes/mindreader.js` and persist sessions (Gap #4 — only in #595, not merged yet):** Extract `server/index.js:L1134–L2292` into a dedicated router matching the 19 existing route modules, and back `guessMindSessions` / `reverseSessions` with a TTL store (MongoDB TTL index or Redis).
5. **Add Vitest component tests for Mind Reader (Gap #5 — only in #595, not merged yet):** Add `MindReaderApp2.test.jsx` and `ScratchCardModal.test.jsx` mocking `/api/mindreader/*` to cover clue stepping, hint counting, modal reset, and star evaluation.
6. **Decompose Mind Reader UI and fix `useEffect` warnings (Gap #6 — only in #595, not merged yet):** Wrap `loadWorldsAndProgress` in `useCallback`, add `cinematicStep` to the effect deps, and split lobby/map/playing/victory phases into smaller components under `client/src/mindreader/`.
7. **Expose degraded-mode health telemetry on MongoDB fallback (Gap #7 — only in #595, not merged yet):** Log a structured warning and expose a `persistence: 'memory-fallback'` flag in `/api/health` whenever `getOptionalUser` switches to `inMemoryProfiles`.

## 6. My Contribution (PR #595 — Not Merged Yet)

My primary contribution to Tenali is **Read Tenali's Mind** (PR #595, follow-up to #101 / #371), an interactive mathematical deduction feature built collaboratively with Kratika Varshney (`@Kratikavarshney-16`).

### Git Delta Summary (vs. `upstream/main`)

- **Committed branch delta (`git diff --stat upstream/main...HEAD`):** 45 files changed, +28,697 insertions, -132 deletions
- **Non-merge commits:** 122 (`Tanishkaasharmaa`), 10 (`Kratikavarshney-16`)
- **`client/src/App.jsx` diff vs. `upstream/main`:** +64 / -17 committed (+49 / -17 with current working tree edits)

### My Contributions — Tanishka Sharma (`@Tanishkaasharmaa`, 122 non-merge commits)

- **Phase 1 — Mind Reader & Reverse Mind Reader MVP:** Built the pre-game anticipation flow, avatar expression animations, board shake/feedback, Risk Meter slider, Royal Gamble cinematic sequence, post-mortem results screen, and Reverse Mind Reader backend APIs (`POST /api/game/*`), caching, knowledge base, dual-mode lobby selector, telemetry, win-streak cosmetics, and difficulty decoupling.
- **Phase 2 — Curriculum Expansion, UI Polish & Zero-Dependency Audio:**
  - Built Guess Mind (`client/src/MindReaderApp2.jsx`, `MindReader2.css`), serpentine SVG level map with tooltips/auto-scroll, 5-round clue stepper (R1 → R5), pure-deduction star evaluation, XP breakdown, and confetti fanfare.
  - Expanded gameplay to 7 worlds (`server/data/worlds.json`), 84 levels (`levels.json`), and **420 concepts** (`concepts.json`).
  - Built `ScratchCardModal.jsx` (340 lines), `CandidateCard.jsx`, `SpeechBubble.jsx`, `TenaliAvatar.jsx`, `StudentAvatar.jsx`, `avatarAssets.js`, and zero-dependency Web Audio API sound synthesis in `client/src/audioContext.js` (240 lines).
- **PR Review Cleanup & Security/Correctness Hardening:**
  - Scoped all Mind Reader dark/light contrast rules under `.royal-mystery-arena` in `MindReader2.css`, removed hardcoded colors from `index.css`, and restored `--clr-bg: #1a1614` / `--clr-card: #2c2622` in `App.css`.
  - Removed the `#tenali-version` badge IIFE from `App.jsx`, reverted `.gitignore` doc/plan entries, and pruned `client/eslint-suppressions.json` (`no-unused-vars` for `src/App.jsx`: 204 → 203).
  - Hardened `/api/mindreader/*` endpoints: removed `conceptId` from `POST /api/mindreader/start` request/response, stopped `POST /api/mindreader/end` from mutating `mrr` from client outcomes, scoped `levelProgress` unlocks to `worldId` aligned with `requiredUnlockXP`, and rejected unknown (`400`) or locked (`403`) skins in `POST /api/mindreader/equip`.
  - Added 8 passing standalone tests in `server/__tests__/mindreader.test.js`.

### Co-Contributor Credit — Kratika Varshney (`@Kratikavarshney-16`, 10 non-merge commits)

- Improved the Mind Reader inference engine and question selection accuracy (`server/mindReaderEngine.js`, `server/mindReaderKB.js`).
- Added the You Guess challenge mode backend (`server/challengeConfig.js`, `server/challengeService.js`, `server/mindReaderEvents.js`).
- Added the initial level-selection UI in `client/src/MindReaderApp2.jsx` and contributed question-bank updates across `server/data/concepts.json`, `levels.json`, and `worlds.json`.
- Prototyped a separate `adventure/` feature that was later removed from this branch during PR #595 scoping.