# Contributor Onboarding: Devika Nambiar (`@devikanambiar05`)

## 1. What is Tenali?

Tenali is an open-source maths learning platform for school-age learners. It is named after the scholar Tenali Raman. Instead of a fixed worksheet, it generates practice questions on the fly across many topics, from basic arithmetic to calculus and linear algebra. It changes the difficulty as the learner answers, and it can explain any question step by step.

It serves two groups: learners (mainly K-12 students) who want practice that adapts to them, and teachers or parents who want structured topics with explanations. It also works as a real codebase for student developers to contribute to.

The problem it tackles is that many children can follow a method but have never understood why it works. Practice platforms drill answers without fixing the misunderstanding underneath. Tenali tries to combine unlimited practice with explanations and, increasingly, guided learning before assessment.

## 2. What do I understand by Tenali, as a system?

**Users.** Learners (guest or logged in), and maintainers who review PRs and deploy the site.

**Main entities.** Each puzzle type has a `GET /<type>-api/question` route and a `POST /<type>-api/check` route. There is a difficulty ladder (easy, medium, hard, extra hard), a home grid of topic tiles registered in `client/src/features/tiles.js`, JWT-based login, a live Battle Arena over Socket.IO, a multi-language code playground, and learning modules such as the Concept Playgrounds and the Addition Learning Journey.

**Flow of data.** A learner picks a tile. The React app requests a question from the matching route, and the server generates it for the current difficulty. The learner submits an answer to the `check` route. If the request includes `solve: true`, the server returns a step-by-step explanation. The client adjusts difficulty from the learner's recent answers, and logged-in learners' progress is stored in MongoDB.

**Learning journey (the part I worked on).** The Addition module lets a learner choose Learning or Assessment mode. The learning journey runs through mission cards and activities (Try It, Pre-Symbol Addition, Numeral Discovery). A wrong answer in a Try-It activity sends the learner to a remediation activity before returning to where they were.

## 3. Current state of the repository

- **Frontend:** React 19 with Vite. Most of the app lives in `client/src/App.jsx`, with newer features split into components under `client/src/components/` and `client/src/features/`.
- **Backend:** Node.js with Express 5. Puzzle routes live in grouped router modules under `server/routes/`.
- **Data and auth:** MongoDB through Mongoose with an in-memory fallback, and JWT authentication.
- **Testing and CI:** client tests with Vitest and Testing Library, server tests, and a BKT unit test. Client lint is a blocking CI check.
- **Deployment:** PRs merged into `main` deploy to `tenali.fun/summership/`.
- **Implemented features:** around 93 puzzle API routes, adaptive difficulty, Battle Arena, Concept Playgrounds with spaced review, a code playground, proctoring, and gamification.

## 4. Gaps observed in the code

These were checked against `upstream/main` (commit `c55ba173`) unless noted.

### Gap 1: `client/src/App.jsx` is a very large file and causes merge conflicts

- **Where:** `client/src/App.jsx`, about 65,800 non-empty lines in total. The `AdditionApp` component starts at line 50493.
- **What:** Dozens of unrelated features live in one file.
- **Why it matters:** Any two PRs touching it can conflict. My first Addition PR (#67) was closed after a merge conflict in this file. While resolving it, an early-return block for the standard quiz screen ended up in front of the learning journey, so none of the journey's input screens were reachable. I fixed it by restricting that block to `phase === 'welcome'`. A file this size makes mistakes like this easy to miss. The repo already tracks the extraction work in issue #234.

### Gap 2: There are two copies of the BKT code, and the client copy has no importer

- **Where:** `server/lib/bkt.js` and `client/src/bkt.js` both define `bktUpdate` at line 19.
- **What:** Searching `server` and `client/src` for "bkt", the only non-test importer I found is `server/lib/dailyWarmup.js:13`, which requires the server copy. I found no file importing the client copy. The README says BKT is not yet wired into the session flow, so it is unclear to a new contributor which copy is the real one.
- **Why it matters:** Two copies can drift apart, and an unused file misleads contributors about how mastery is calculated. Issue #291 already tracks de-duplication; this confirms it still applies.

### Gap 3: The Addition journey's progress is not saved on the server

- **Where:** `client/src/components/MissionCard.jsx`, lines 46 to 69, in my PR #597 (not yet on `main`).
- **What:** The only persistence I found in the learning components is `sessionStorage` there. The other learning components store nothing, and I found no server call for mission progress.
- **Why it matters:** Progress is lost when the tab closes and is not tied to the learner's account or mastery record.

### Gap 4: Existing lint errors are hidden by a suppressions file

- **Where:** `client/eslint-suppressions.json` and `npm run lint` in `client/`.
- **What:** On current `main`, `npm run lint` reports 0 errors, because the existing errors are listed in `client/eslint-suppressions.json`, not fixed. My PR #597 adds 3 new errors in `client/src/App.jsx` (lines 50532, 50538 and 51200), which I am fixing in that PR.
- **Why it matters:** A clean lint result on `main` means the known errors are suppressed, not that the code is error-free. Contributors need to know to keep their own changes lint-clean and to remove suppressions as they fix files. Issues #257 and #338 already track the overall work.

## 5. Ideas for the project

1. **Move `AdditionApp` into its own module** (fixes Gap 1).
   - *What:* Extract it from `App.jsx` into a feature folder and keep one small registration line in `modeMap`.
   - *Why:* It shrinks the conflict surface and matches issue #234.
   - *How:* Move the component and its imports, keep the same props, and run the client tests and a manual pass through the journey.
2. **Keep one shared BKT implementation** (fixes Gap 2).
   - *What:* Keep `server/lib/bkt.js` as the source of truth and delete or replace the unused client copy.
   - *Why:* It removes duplicate code and confusion about which copy is used.
   - *How:* Confirm nothing imports the client copy, remove it, and update the README's BKT description.
3. **Persist journey progress through the server's mastery pipeline** (fixes Gap 3).
   - *What:* Report completed missions and misconceptions to the server, the way the README says Concept Playgrounds report completed stages to `lil/processAttempt`.
   - *Why:* Progress would survive refreshes and could feed adaptive recommendations.
   - *How:* Send a result after each mission for logged-in learners, and keep `sessionStorage` as the fallback for guests.
4. **Shrink the lint suppressions list** (fixes Gap 4).
   - *What:* Fix the suppressed errors file by file, starting with the files in issues #258 and #259, and remove their entries from `client/eslint-suppressions.json`.
   - *Why:* It turns the suppressions list from a hiding place into a to-do list.
   - *How:* One file per PR. After fixing a file, run `npx eslint . --prune-suppressions` in `client` (as CONTRIBUTING.md describes) to remove obsolete entries.

## 6. My contribution

- **Addition Learning Journey (PR #597, closes #130).** Adaptive misconception detection with targeted remediation, mission progression that shows each mission card once, and graduated scaffolding in the counting activity (guided counting after three misses, then a glowing correct answer).
- **Bringing the PR up to date.** I merged the latest `main`, resolved the `App.jsx` conflict, and moved the character SVGs and constants into `TryItCharacters.jsx` and `tryItCharacterMaps.js`. Client tests, server tests and the BKT test passed locally. I am still fixing the lint errors in `client/src/App.jsx` in that PR.
- **This document.** I wrote it after checking each gap against `upstream/main`, so that the gaps and the ideas can be picked up later as separate issues.
