# Contributor Onboarding — Tanishka Sharma

- **Contributor:** Tanishka Sharma (`@Tanishkaasharmaa`)
- **Co-Contributor:** Kratika Varshney (`@Kratikavarshney-16`)
- **Target Repository:** `vicharanashala/tenali` (`main` branch)
- **Primary Feature Contribution:** *Read Tenali's Mind* (`#595`, follow-up to `#101` / `#371`)

---

## 1. What is Tenali?

Tenali is an open-source adaptive mathematics learning platform built around interactive puzzles, conceptual labs, multiplayer duels, and step-by-step explanations. Named after Tenali Raman—a scholar remembered for wit and logical reasoning—the platform aims to move learners past static worksheets and rote memorization.

It primarily serves **K–12 students** looking for engaging, self-paced math practice, **educators** who want structured curriculum coverage from basic arithmetic through linear algebra and calculus, and **student developers** contributing to a full-stack ed-tech codebase. Instead of repeating fixed problem sets, most math questions are generated algorithmically on the fly with difficulty adjusting automatically to each learner's performance, while supplementary modules (like vocabulary, general knowledge, and riddles) draw from curated question banks.

---

## 2. What Do I Understand by Tenali (as a System)?

As a full-stack system, Tenali serves three groups: **students** (who can play as guests or with JWT-authenticated accounts), **educators/admins** (who can monitor optional proctored sessions and curriculum progress), and **open-source contributors/maintainers** (who build modular puzzles and ship releases).

The core architecture centers on a single Node.js/Express server (`server/index.js`, port `4000`) and a React 19 + Vite 8 frontend (`client/`, dev port `5173` proxying `*-api` and `/api` calls). The main entities and flows fit together as follows:

- **Home & Discovery Layer:** The frontend reads tile metadata from `client/src/features/tiles.js` (`TILES` and `FEATURED_TILES`) to render the home grid and route learners into either topic quizzes, concept labs, games, or multiplayer modes.
- **Question → Check → Explain Loop:** Nearly every puzzle topic follows a consistent contract: the client fetches a question via `GET /<type>-api/question` at the learner's current difficulty tier, submits an answer via `POST /<type>-api/check`, and can request a step-by-step walkthrough by sending `{ solve: true }` in the POST body.
- **Adaptive Difficulty & Progress:** Each quiz adjusts difficulty dynamically based on recent accuracy. When MongoDB is connected, progress, streaks, topic milestones, and user stats persist through Mongoose models (`User`, `Progress`, `UserStats`, `UserTopicProgress`, `MindReaderAnalytic`, etc.); when MongoDB is unavailable, the server falls back to in-memory storage so local development stays functional.
- **Real-Time & Auxiliary Modes:** Alongside standard quizzes, the system runs a Socket.IO-powered 1-vs-1 **Battle Arena** (`BattleApp.jsx`), an optional webcam/focus-event **Proctoring System**, a multi-language **Code Playground** (`PlaygroundApp.jsx`), and interactive deduction games like **Read Tenali's Mind**.
- **Deployment Topology:** Contributor PRs merge into `main`, which deploys automatically to `tenali.fun/summership/`. The bare root domain (`tenali.fun/`) is served separately from the `tenali-root` branch after maintainer syncs.

---

## 3. Current State of the Repository — What Has Been Done So Far

### Tech Stack
- **Frontend (`client/package.json`):** React `^19.2.4`, Vite `^8.0.0`, `framer-motion` `^12.42.2`, `three` `^0.185.1` (`@react-three/fiber`, `@react-three/drei`), `chart.js` `^4.5.1`, `mafs` `^0.21.0`, `mathjs` `^15.2.0`, `axios` `^1.13.6`, `socket.io-client` `^4.8.3`, `face-api.js` `^0.22.2`, `canvas-confetti` `^1.9.4`, `lucide-react` `^1.23.0`, ESLint `^9.39.4`, and Vitest `^5.0.2` with React Testing Library.
- **Backend (`server/package.json`):** Express `^5.1.0` (CommonJS), Mongoose `^9.6.1`, Socket.IO `^4.8.3`, `jsonwebtoken` `^9.0.3`, `bcryptjs` `^3.0.3`, `express-rate-limit` `^8.6.1`, `cors` `^2.8.5`, `http-proxy-middleware` `^3.0.5`, `mathjs` `^15.2.0`, Vitest `^4.1.10`, and `supertest` `^7.2.2`.

### Implemented Subsystems & Modularization
- **Backend route split:** `server/routes/` now organizes puzzle APIs into **19 modular route files** (`advanced.js`, `algebra.js`, `arithmetic.js`, `calculus.js`, `contrast.js`, `darts.js`, `financial.js`, `geometry.js`, `la-mission-quiz.js`, `matrixmystics.js`, `misc.js`, `review.js`, `riddle.js`, `stats.js`, `sudoku.js`, `transfer.js`, `trig.js`, `visual-math.js`, `wordCreator.js`). `server/index.js` is currently `4,359` lines.
- **Frontend tile registry:** `client/src/features/tiles.js` (`125` lines) holds **`94` entries in `TILES`** (`87` visible top-level tiles, `7` folded into parents via `foldInto`) plus **`8` `FEATURED_TILES`**, spanning 8 category buckets (`algebra`, `shape-space`, `number-foundations`, `shelf`, `everyday-maths`, `linear-algebra`, `calculus`, `data-chance`).
- **Core features in place:** Authentication (`server/auth.js`, env-sourced `TENALI_SEED_USERS`), Battle Arena (`BattleApp.jsx`), adaptive difficulty / BKT scaffolding (`server/lib/bkt.js`), Learning Journey endpoints (`server/index.js:2306–2367`), Playground (`PlaygroundApp.jsx`), and Proctoring/emotion telemetry (`client/src/proctor/`, `server/index.js:2470–2561`).
- **Remaining monolith:** `client/src/App.jsx` is still `68,865` lines and continues to house `modeMap` and many inline quiz components.

---

## 4. Gaps Observed in the Code

1. **Monolithic `client/src/App.jsx` with no code splitting**
   - **Where:** `client/src/App.jsx` (`68,865` lines; `0` uses of `React.lazy` or dynamic `import()`).
   - **What:** Nearly every quiz and feature component is statically imported or defined inline in one file. Babel explicitly warns that it deoptimizes styling because the file exceeds 500 KB.
   - **Why it matters:** Increases initial bundle size, slows down local tooling/linting, and turns unrelated feature PRs into frequent merge conflicts.

2. **Inconsistent browser history handling (`pushState` vs. `replaceState`)**
   - **Where:** `client/src/App.jsx:42348–42387` and `client/src/App.jsx:44879–45414`.
   - **What:** Entering a mode pushes history with `window.history.pushState` (`L42348`), whereas several view transitions (`L42353`, `L42357`, `L44879`, `L45326`, `L45345–45414`) overwrite the entry with `replaceState`.
   - **Why it matters:** Browser Back/Forward behavior becomes inconsistent and can skip intermediate views such as `/?view=puzzles`.

3. **Circular dependency between `MindReaderApp.jsx` and `App.jsx`**
   - **Where:** `client/src/MindReaderApp.jsx:2` (`import { API, authGetToken, QuizLayout } from './App';`), while `App.jsx` imports `MindReaderApp`.
   - **What:** Extracted feature components reach back into `App.jsx` for shared helpers (`API`, `authGetToken`, `QuizLayout`).
   - **Why it matters:** It works at runtime only because those bindings are accessed inside function execution rather than module initialization. Future refactors or isolated unit tests risk hitting temporal dead zone (TDZ) errors.

4. **Inline Mind Reader routes and volatile in-memory sessions in `server/index.js`**
   - **Where:** `server/index.js:1147–2285` (`inMemoryProfiles` at `L1186`, `guessMindSessions` `Map` at `L1459`, `reverseSessions` `Map` at `L1490`).
   - **What:** All 14 Mind Reader / Game / Guess Mind endpoints (~1,150 lines) still live inline in `server/index.js` instead of a dedicated `server/routes/` module, and active game sessions live only in process memory.
   - **Why it matters:** Any server restart drops in-progress sessions and guest MRR profiles mid-game, prevents horizontal scaling, and keeps `server/index.js` larger than necessary.

5. **No automated client tests for Mind Reader**
   - **Where:** `client/src/` (existing tests cover `gymFold`, `tiles`, `detective`, `CureFlow`, and `quizFixes`, but there are no test files for `MindReaderApp.jsx`, `MindReaderApp2.jsx`, or `ScratchCardModal.jsx`).
   - **What:** Core flows—5-round clue stepping, hint decrement, scratch-card state reset, and star computation—lack Vitest / React Testing Library coverage.
   - **Why it matters:** Regressions in the deduction loop or UI state transitions currently require manual click-through testing to catch.

6. **Remaining `react-hooks/exhaustive-deps` warnings and large single-component state**
   - **Where:** `client/src/MindReaderApp2.jsx:384–389` (missing `loadWorldsAndProgress` dependency) and `client/src/MindReaderApp.jsx:357–362` (missing `cinematicStep` dependency).
   - **What:** Both components manage ~25+ `useState` hooks inside single files (`1,412` and `1,875` lines) with omitted `useEffect` dependencies.
   - **Why it matters:** Stale closures can cause subtle UI desyncs across phase transitions, and monolithic components are harder to test and maintain.

7. **Silent fallback to in-memory profiles on MongoDB disconnect**
   - **Where:** `server/index.js:1186–1218` (`inMemoryProfiles` and `getOptionalUser` at `L1190–1200`).
   - **What:** When `mongoose.connection.readyState !== 1`, `getOptionalUser` silently switches to `inMemoryProfiles`.
   - **Why it matters:** Helpful for local development without MongoDB, but in production a transient database disconnect could silently discard MRR/streak updates without surfacing a degraded-mode warning.

---

## 5. Ideas for the Project

1. **Adopt incremental `React.lazy` code splitting in `App.jsx`:**
   - *What:* Wrap already-extracted feature components (starting with `MindReaderApp.jsx` and `MindReaderApp2.jsx`) in `React.lazy` + `<Suspense>` inside `client/src/App.jsx`.
   - *Why:* Reduces initial bundle size and pairs naturally with the ongoing component-extraction epic (`#234`).
   - *How:* Introduce a shared loading fallback inside `App()` and migrate extracted components behind dynamic imports one batch at a time.

2. **Centralize navigation state in `client/src/lib/router.js`:**
   - *What:* Replace scattered `pushState`/`replaceState` calls in `client/src/App.jsx:42348–45414` with one small navigation helper.
   - *Why:* Makes browser Back/Forward predictable across every view and mode.
   - *How:* Standardize on `pushState` for user-initiated transitions and add a single `popstate` listener in `App()`.

3. **Extract shared client helpers to break the `App.jsx` circular import:**
   - *What:* Move `API`, `authGetToken`, and `QuizLayout` out of `client/src/App.jsx` into dedicated modules (e.g., `client/src/lib/api.js` and `client/src/components/QuizLayout.jsx`).
   - *Why:* Eliminates the circular import used by `MindReaderApp.jsx` (and sibling labs like `EquationCraftingLab.jsx` and `WaterJugLab.jsx`) and makes components safely unit-testable in isolation.
   - *How:* Re-export them from `App.jsx` temporarily for backward compatibility while updating extracted components to import directly.

4. **Move Mind Reader routes into `server/routes/mindreader.js` and persist sessions:**
   - *What:* Extract `server/index.js:1147–2285` into a dedicated router matching the 19 existing route modules, and back `guessMindSessions`/`reverseSessions` with a TTL store.
   - *Why:* Keeps `server/index.js` lean and prevents server restarts from wiping active deduction games.
   - *How:* Mount `app.use(mindReaderRouter)` in `server/index.js` and store active session state in MongoDB (with TTL indexes) or Redis instead of module-level `Map` instances.

5. **Add Vitest component tests for Mind Reader:**
   - *What:* Add `client/src/MindReaderApp2.test.jsx` and `client/src/ScratchCardModal.test.jsx`.
   - *Why:* Catches regressions in clue progression, hint counting, modal reset logic, and star calculation automatically in CI.
   - *How:* Mock `/api/mindreader/*` with Vitest and assert state transitions with React Testing Library.

6. **Decompose Mind Reader UI and resolve `useEffect` dependency warnings:**
   - *What:* Wrap `loadWorldsAndProgress` in `useCallback` (`MindReaderApp2.jsx:308`), fix the `cinematicStep` dependency (`MindReaderApp.jsx:362`), and split lobby/map/playing/victory views into smaller components.
   - *Why:* Removes stale-closure risks and makes each game phase easier to read and maintain.
   - *How:* Extract view-specific JSX and local UI state into focused sub-components under a `client/src/mindreader/` folder.

7. **Expose degraded-mode health telemetry on MongoDB fallback:**
   - *What:* Surface a structured warning log and boolean flag (e.g., in `/api/health`) whenever `getOptionalUser` (`server/index.js:1190–1200`) falls back to `inMemoryProfiles`.
   - *Why:* Preserves local zero-DB ergonomics while ensuring production disconnects never silently lose progress.
   - *How:* Track fallback activations inside the auth/profile helper and report `persistence: 'memory-fallback'` in the health payload.

---

## 6. My Contribution

My primary contribution to Tenali is **Read Tenali's Mind** (PR `#595`, follow-up to `#101` / `#371`), an interactive mathematical deduction feature built collaboratively with Kratika Varshney (`@Kratikavarshney-16`).

### My Contributions — Tanishka Sharma (`@Tanishkaasharmaa`, `122` non-merge commits)
- **Phase 1 — Tenali Mind Reader & Reverse Mind Reader MVP:**
  - Built the pre-game anticipation flow, avatar expression animations, board shake/visual feedback, Risk Meter slider, Royal Gamble cinematic sequence, rich results screen/post-mortem, and cheat-detection fix.
  - Built the Reverse Mind Reader MVP backend APIs, caching, knowledge base, dual-mode lobby selector, telemetry, win-streak multipliers/cosmetics, and decoupled Easy/Medium/Hard difficulties.
- **Phase 2 — Curriculum Expansion (84 Levels), UI Polish & Zero-Dependency Audio:**
  - Built the *Guess Mind* frontend (`client/src/MindReaderApp2.jsx`, `MindReader2.css`), serpentine SVG level map with tooltips, auto-scroll, locked-node highlight fixes, 5-round clue stepper (`R1 → R5`), pure-deduction star evaluation, sequential XP breakdown, and confetti fanfare.
  - Expanded gameplay to **84 curriculum levels across 7 kingdoms** (`server/data/worlds.json`, `server/data/levels.json`), added educational hints for all **152 concepts** (`server/data/concepts.json`), and aligned 4-option candidate pools for replayability.
  - Built `client/src/ScratchCardModal.jsx` (`340` lines), `CandidateCard.jsx`, `SpeechBubble.jsx`, `TenaliAvatar.jsx` (`282` lines), `StudentAvatar.jsx` (`374` lines), `avatarAssets.js`, and integrated 14 illustrated PNG avatars (`client/src/assets/avatars/`).
  - Implemented zero-dependency Web Audio API sound synthesis in `client/src/audioContext.js` (`240` lines) with auto-unlock.
- **PR Review Cleanup & Modular Extraction:**
  - Replaced hardcoded `SEED_USERS` in `server/auth.js` with `const SEED_USERS = [...ENV_SEED_USERS];`, unified `JWT_SECRET = auth.JWT_SECRET` in `server/index.js`, and fixed a Mongoose 9 `pre('save')` hook guard issue in `server/auth.js`.
  - Removed unrelated files (`vocab/Tenali/`, root planning docs, `server/test_*.js` scripts) and separate Adventure prototype code to keep PR `#595` focused.
  - Registered the `mindreader` tile in `client/src/features/tiles.js` (`L55`) and synced cleanly with `upstream/main`'s `TILES.filter((t) => !t.foldInto)` logic.
  - Cleared ESLint errors to **0 errors** in `MindReaderApp.jsx`, `MindReaderApp2.jsx`, `ScratchCardModal.jsx`, and `audioContext.js`, and **0 unsuppressed errors** in `App.jsx`.
  - Extracted `MindReaderApp` into `client/src/MindReaderApp.jsx` (`1,412` lines), shrinking the `client/src/App.jsx` diff against `upstream/main` from **`+1,477 / -18`** down to **`+64 / -17`** (~95.7% smaller).

### Co-Contributor Credit — Kratika Varshney (`@Kratikavarshney-16`, `10` non-merge commits)
- Improved the Mind Reader inference engine and question selection accuracy (`server/mindReaderEngine.js`, `server/mindReaderKB.js`).
- Added the *You Guess* challenge mode backend (`server/challengeConfig.js`, `server/challengeService.js`, `server/mindReaderEvents.js`).
- Added the initial level-selection UI in `client/src/MindReaderApp2.jsx` and contributed major question-bank updates across `server/data/concepts.json`, `levels.json`, and `worlds.json`.
- Also prototyped a separate `adventure/` feature (`client/src/adventure/`, `server/adventure/`, `server/test_adventure.js`), which was later removed from this branch during PR `#595` scoping.

Overall branch delta (`git diff --stat upstream/main...HEAD`): **`46` files changed, `+28,697` insertions, `-279` deletions**.