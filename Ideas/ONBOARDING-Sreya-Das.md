# Tenali Contributor Onboarding Document

**Contributor:** Sreya Das  
**GitHub:** [sreya0410](https://github.com/sreya0410)  
**Repository:** [github.com/vicharanashala/tenali](https://github.com/vicharanashala/tenali)  
**Date:** December 2026

---

## 1. What is Tenali?

Tenali is a web-based adaptive learning platform focused mainly on school mathematics, with extra modules for logic, vocabulary, and general knowledge. Named after the scholar Tenali Raman, it tries to make math practice feel like an interactive activity rather than a static worksheet.

Instead of relying only on fixed question lists, most math puzzles are generated on the server when a student requests them, while saved banks handle content like General Knowledge (`chitragupta/questions/`), vocabulary (`vocab/questions/`), and riddles (`server/riddles/riddles.json`). As students answer, the difficulty adapts to how they are doing, and they can ask for step-by-step solutions whenever they get stuck.

The platform serves K-12 learners practising on their own, teachers or proctors reviewing progress, and open-source contributors working on new modules and fixes. Alongside regular quizzes, Tenali also has real-time multiplayer duels, visual labs, and structured learning paths.

---

## 2. What do you understand by Tenali as a system?

I understand Tenali as a web application with a React frontend (`client/`), a Node/Express backend (`server/`), and MongoDB via Mongoose for persistent data.

The frontend is built with React 19 and Vite 8. Most screen switching is handled inside `client/src/App.jsx`, where a `mode` state looks up the right component in `modeMap` (`App.jsx:44599-44714`) and keeps `?mode=` synced in the URL. Home-screen cards live separately as plain data in `client/src/features/tiles.js`.

A typical practice flow is:

student picks a tile -> `modeMap` mounts the quiz component -> the client requests `GET /<type>-api/question?difficulty=<level>` -> the student submits an answer (or clicks Solve) to `POST /<type>-api/check` -> the server grades it and attaches a worked explanation if asked -> the client updates score, adaptive difficulty, and XP/hints (`useQuizHintsAndXp`) -> signed-in progress is saved to MongoDB.

Beyond standard quizzes, the backend handles JWT auth with bcrypt password hashing (`server/auth.js`), Socket.IO rooms for the Battle Arena, a restricted code playground (`server/compiler.js`), and a 69-topic prerequisite graph (`graph/graph-data.json`). In development, `client/vite.config.js` proxies `*-api` and `/api` calls to port `4000`; in production, Express serves `client/dist/` directly.

---

## 3. Current State of the Repository — What Has Been Done So Far

The repository is split into `client/` and `server/`, each with its own `package.json` and scripts.

On the backend, `server/index.js` (`3,206` lines at `6e3e7774`) mounts 18 of the 19 route modules in `server/routes/` (arithmetic, algebra, geometry including trigonometry, calculus, statistics, linear algebra missions, and others; `server/routes/trig.js` is not mounted) alongside `server/auth.js` and `server/explanations.js`. Quality checks include `node server/lib/bkt.test.js` (which runs without external dependencies and passes locally) and Vitest + Supertest suites in `server/__tests__/` and `server/routes/__tests__/`.

On the frontend, `client/src/App.jsx` is still a large file (`68,880` lines), though component extraction into `client/src/apps/` has started (`CoordGeomInteractiveApp.jsx`, `CustomApp.jsx`, `IntervalSchedulingApp.jsx`, `TatsavitApp.jsx`) and tile data is already in `client/src/features/tiles.js`. The client uses Vitest with Testing Library (`npm test`), ESLint with `client/eslint-suppressions.json` (`npm run lint`), and Vite for production builds (`npm run build`).

I also checked `README.md` and `CONTRIBUTING.md` before making changes: new contributors submit this onboarding document in `Ideas/` first, every code PR must close an existing GitHub issue (`Closes #N`), and PRs land on `main`, which deploys to `tenali.fun/summership/` (while `tenali.fun/` runs an older `tenali-root` branch).

---

## 4. Gaps Observed in the Code

The three main gaps I investigated are open, unassigned GitHub issues `#206`, `#204`, and `#517`. I checked the source files on `main` (`6e3e7774`) as well as the live `/summership/` deployment.

### Issue #206 — `client/src/features/tiles.js` and `client/src/App.jsx`

**Where:** `client/src/features/tiles.js` (`lines 16-19`) and `client/src/App.jsx` (`modeMap` at `lines 44614-44617`, and `Column*App` at `lines 48169-50483`).

**What:** On `tenali.fun/summership/?view=puzzles`, the top of the home grid shows four separate cards for column arithmetic (`column-addition`, `column-division`, `column-multiplication`, and `column-subtraction`), even though all four represent one topic and already carry `foldInto: 'basicarith'`. Their order in `tiles.js` also disagrees with `modeMap`.

**Why it matters:** Giving one skill four separate cards crowds the top of the home grid and scatters the four operations. Folding them into a single Written Methods card while keeping all four `column-*` entries in `modeMap` cleans up the grid without breaking `?mode=column-division` deep links.

### Issue #204 — `client/src/App.jsx` (`regularApps`) and `client/src/features/tiles.js`

**Where:** `client/src/App.jsx` (`line 45517`: `const regularApps = TILES`), `client/src/features/tiles.js` (`lines 98-104`), and the seven parent topic apps (`DecimalsApp`, `FuncEvalApp`, `DotProdApp`, `FractionsPage`, `LinearEqApp`, `IndicesApp`, `PolyMulApp`).

**What:** Near the bottom of `tenali.fun/summership/?view=puzzles`, seven MCQ gym tiles (`gymdecimals`, `funcgym`, `dotprodgym`, `fracaddgym`, `lineqgym`, `indicesgym`, `polygym`) sit on the home grid even though `tiles.js` already tags each with `foldInto` naming its parent topic and all seven are already bundled inside the hamburger `gym` mode. Because `App.jsx:45517` uses `TILES` directly without filtering `foldInto`, all seven tiles stay visible on the grid and none of the parent topics link to their gym.

**Why it matters:** All seven gyms appear twice in the product while students inside a parent topic like Indices or Decimals have no way to launch that topic's quick MCQ gym from its start screen.

### Issue #517 — `client/src/components/HintSystem/useHints.jsx` and `client/eslint-suppressions.json`

**Where:** `client/src/components/HintSystem/useHints.jsx` (`lines 2` and `60-63`), `client/eslint-suppressions.json` (`lines 131-135`), and `client/src/App.jsx` (`GymApp` at `line 56745`, `RandomMixApp` at `line 57881`, `modeMap` at `lines 44599-44714`).

**What:** On the live `tenali.fun/summership/` site, opening `?mode=randommix` or `?mode=gym` currently crashes to a blank dark page with `ReferenceError: finished is not defined`. On `main`, `finished` has already been added to `GymApp` (`App.jsx:56744`) and `RandomMixApp` (`App.jsx:57880`), but a real `no-undef` bug is still sitting inside `useQuizHintsAndXp` (`useHints.jsx`), which both components call: at line 62, guest completions call `changeXp(data.totalAward)` even though line 2 only imports `{ API, setLocalXp }` from `./hintUtils.js` (`changeXp` is exported at `hintUtils.js:16`). ESLint flags this as `no-undef`, but `eslint-suppressions.json` (`lines 131-135`) suppressed it. There was also no test covering guest XP completion or checking `modeMap` definitions.

**Why it matters:** Whenever a guest student finishes a quiz that awards bonus XP, `useHints.jsx:62` throws a `ReferenceError` instead of saving their XP. Suppressing `no-undef` hides real runtime crashes until a student hits them.

While running `npm run build` and `npm run lint` locally on `client/`, I also noted that `vite build` produces a `6,000.83 kB` main bundle (`dist/assets/index-*.js`) with no `React.lazy` splitting yet, and `App.jsx` (`68,880` lines) makes full-client ESLint slow to run locally.

---

## 5. Ideas for the Project

### Idea 1 — Respect `foldInto` metadata on the home grid

**What:** Filter `foldInto` entries out of `regularApps` in `App.jsx`, combine the four column tiles into one Written Methods entry (`#206`), and move the seven MCQ gyms inside their parent topics (`#204`).

**Why:** Removing duplicate gym cards and redundant column tiles keeps the home grid focused without breaking any `?mode=` links.

**How:** Use `TILES.filter((t) => !t.foldInto)` in `App.jsx`, add an optional `backLabel` prop to `QuizLayout` and `makeMCQuizApp` so sub-modes return to their parent screen, and add a button on each parent's start screen.

### Idea 2 — Clear `no-undef` suppressions and add tests for hooks and `modeMap`

**What:** Fix remaining `no-undef` bugs (starting with `changeXp` in `useHints.jsx`), remove their `eslint-suppressions.json` entries, and add Vitest checks around `useQuizHintsAndXp` and `modeMap`.

**Why:** Unlike formatting rules, `no-undef` errors are runtime crashes. Leaving them baselined lets broken imports ship to learners.

**How:** Import missing symbols (`changeXp`), test guest and signed-in completion effects with mocked `fetch`, and check that `GymApp`, `RandomMixApp`, and `modeMap` targets stay defined.

### Idea 3 — Keep extracting `App.jsx` components and shared helpers

**What:** Move shared helpers (`QuizLayout`, `useTimer`, `renderFeedback`) out of `App.jsx` into `client/src/components/` and `client/src/hooks/`, and continue extracting mode screens into `client/src/apps/`.

**Why:** A `68,880`-line `App.jsx` slows down ESLint, creates merge conflicts across PRs, and keeps the main bundle at `6,000.83 kB`.

**How:** Extract the shared helpers first so standalone files in `client/src/apps/` do not need circular imports back to `App.jsx`, then move `modeMap` out so heavy labs can be loaded with `React.lazy`.

---

## 6. Your Contribution

During my onboarding, I investigated three open, unassigned frontend issues: `#206`, `#204`, and `#517`. I read the affected files on `main` (`6e3e7774`) and prepared separate fixes on three branches so each issue can be tested and reviewed independently.

### #206 — Written Methods

I replaced the four separate column tiles in `client/src/features/tiles.js` with one `written-methods` entry under `number-foundations`, added `WrittenMethodsApp` in `client/src/App.jsx` with the four operations in order (`+`, `−`, `×`, `÷`), and added `backLabel` support to `QuizLayout` and the four `Column*App` components while keeping all four `column-*` keys in `modeMap` so direct links still work. I also added unit tests in `client/src/features/tiles.test.js`.

I verified the changes with:

`npx vitest run src/features/tiles.test.js`  
`npx eslint src/features/tiles.js src/features/tiles.test.js --suppressions-location eslint-suppressions.json`  
`npm run build`

This is the fix I am submitting as my first issue-linked contribution PR.

### #204 — Fold 7 Gym Tiles

I updated `regularApps` in `client/src/App.jsx` to filter out `foldInto` entries (`TILES.filter((t) => !t.foldInto)`), added `backLabel` support to `makeMCQuizApp` and `QuizLayout`, and surfaced each of the seven MCQ gyms inside its parent topic (`DecimalsApp`, `FuncEvalApp`, `DotProdApp`, `FractionsPage`, `LinearEqApp`, `IndicesApp`, and `PolyMulApp`) while keeping their `modeMap` entries working. I also added `client/src/features/gymFold.test.js` and ran Vitest, ESLint on the test file, and `npm run build`.

This fix is prepared separately and is intended to be my second issue-linked contribution after `#206`.

### #517 — Guest XP `no-undef` Fix and Tests

I verified that `finished` is already declared in `GymApp` and `RandomMixApp` on `main`, and fixed the remaining `no-undef` bug in `client/src/components/HintSystem/useHints.jsx` by importing `changeXp` from `./hintUtils.js`. I also removed `useHints.jsx`'s `no-undef` suppression from `client/eslint-suppressions.json`, added `client/src/components/HintSystem/useHints.test.jsx` to test guest/signed-in XP updates and `GymApp`/`RandomMixApp`/`modeMap` definitions, and ran Vitest, ESLint on both files, and `npm run build`.

This fix is also prepared separately and is intended to be my third issue-linked contribution.

At this stage, this onboarding PR contains only `Ideas/ONBOARDING-Sreya-Das.md`, and `#206` is ready for submission as the first code PR. The fixes for `#204` and `#517` are prepared separately and will be submitted as their own issue-linked PRs so each issue can be reviewed independently.
