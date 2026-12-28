# Tenali Contributor Onboarding Document

**Contributor:** Bhoomika Agarwal
**GitHub:** [bhoomika0910](https://github.com/bhoomika0910)
**Repository:** [github.com/vicharanashala/tenali](https://github.com/vicharanashala/tenali)
**Focus area:** Vachana Literary Lab (levels for the Vachana modules)
**Date:** December 2026

---

## 1. What is Tenali?

Tenali is a free, web-based platform where school students practise maths. It is named after Tenali Raman, the court wit known for clever problem solving. The main users are young learners, and the repo names two groups of them, Taittiriya and Tatsavit.

The problem it goes after is simple. A normal worksheet has a fixed set of questions. A strong student finishes it and gets bored, a weak student hits a wall, and nobody explains a wrong answer at the moment it happens. Tenali tries to fix this in two ways. The server generates each question when the student asks for it, so practice does not run out. And the difficulty moves up or down depending on how the student is doing, so the work stays in a range that is hard but doable.

A smaller second problem is the one I am working on. Many students lose marks on a word problem because they misread it, not because they cannot calculate. Tenali's calculation puzzles do not train that skill. The Vachana Literary Lab does.

---

## 2. What do you understand by Tenali as a system?

**Who uses it.** Students are the main users. They can play as guests, or log in so that progress follows them. Behind them are maintainers and interns, who add puzzle types and review pull requests. There is also an admin side for supervising exam sessions.

**The main pieces.** A puzzle type is the unit of content. The [Tenali README](https://github.com/vicharanashala/tenali/blob/6e3e7774f9a6151b51c8c25dcfedb564b31ffea6/README.md#L172) lists 93 puzzle API types across 69 topic areas. Each quiz tracks a difficulty score and maps it to four bands (easy, medium, hard, extra hard). Around that sit login with JWT tokens, a MongoDB database for accounts and progress (with an in-memory fallback when the database is off), a Battle Arena for real-time multiplayer over Socket.IO, and a code playground.

**How a question travels.** The student opens a tile on the home grid. The browser asks `GET /<type>-api/question?difficulty=N` and the server builds a fresh question by code. The student answers, and the browser sends `POST /<type>-api/check`. A shared piece of middleware can attach a step-by-step explanation when the student presses Solve. The score then moves up or down and picks the difficulty of the next question.

**Where Vachana fits.** Vachana does not follow this flow. It makes no server calls. Its questions are written into the client code, and its progress is saved in the browser's `localStorage`. The home grid tile opens `/vachana`, and `client/src/vachana/index.jsx` then shows a dashboard of 22 small exercises. Choosing one changes the URL to `/vachana/<id>` with `history.pushState`, with no router library. Exercises that have levels use a shared helper in `VachanaMastery.js`: five correct answers in a row move the student up a level, and three wrong answers in a row move them down.

---

## 3. Current State of the Repository: What Has Been Done So Far

**Tech stack.** React 19 with Vite 8 on the front end. Express 5 on the back end, with MongoDB through Mongoose 9, JWT login and Socket.IO 4. It is deployed on one server at tenali.fun, with nginx in front and a systemd service running Node.

**Implemented features.** The 93 puzzle API types documented in the README, adaptive difficulty, step-by-step explanations, a Battle Arena, a code playground, login, and a learning journey with unlock rules. The home screen lists about 100 tiles.

**Vachana today.** The lab has 22 exercises and about 17,000 lines of code. Only 8 of them have levels.

| Exercise | Levels today |
| --- | --- |
| Inversion Detector | 5 levels on the shared engine |
| Syntactic Rewriter | Levels 0 to 9 with its own unlock tracking, plus the shared engine running alongside |
| Schema Classifier | Levels 0 to 7, 12 questions each, own unlock logic |
| Reading Traps | [8 levels](https://github.com/vicharanashala/tenali/blob/6e3e7774f9a6151b51c8c25dcfedb564b31ffea6/client/src/vachana/exercises/ReadingTraps.jsx#L574-L669) with a level-card screen |
| Vocab Explorer | [Seven stage indices](https://github.com/vicharanashala/tenali/blob/6e3e7774f9a6151b51c8c25dcfedb564b31ffea6/client/src/vachana/exercises/VocabExplorer.jsx#L266-L273): teach, standard, teach, standard, review, boss, final exam |
| Noise Filter | [Defines the same stage types](https://github.com/vicharanashala/tenali/blob/6e3e7774f9a6151b51c8c25dcfedb564b31ffea6/client/src/vachana/exercises/NoiseFilter.jsx#L63-L86), but remaps the stages shown in each tier: Tier 1 has a tutorial, two practice stages, review and a challenge. Later tiers skip the tutorial. A final exam follows the last tier. |
| Equation-to-Story | Several levels, own implementation |
| Notation Literacy | 3 levels |
| The other 14 (Sentence Dissector, Translate English to Math, Story Weaver, Dependency Graph, Readability Analyzer, Pronoun Resolver, Jumbled Words, Paraphrase Matcher, Logical Modifiers, Numberless Problems, Goal-State Predictor, Visual-to-Narrative, Root Decoder, Concept Simplification) | None. One fixed question each |

I classified these by reading the source files.

---

## 4. Gaps Observed in the Code

### Gap 1: 14 Vachana exercises have no levels

- **Where:** the 14 files listed in section 3 under `client/src/vachana/exercises/`. They are between 22 and 61 lines long. Examples: `SentenceDissector.jsx` (61 lines, one sentence at line 3), `StoryWeaver.jsx` (40 lines, one story at line 2), `TranslateEnglishMath.jsx` (38 lines, one target equation at line 3).
- **What:** each file holds a single hard-coded question. There is no question bank, no level, no score and no saved progress.
- **Why it matters:** a student can finish these in under a minute and has nothing more to do. The lab looks complete on the dashboard, but 14 of its 22 tiles teach almost nothing.

### Gap 2: Three different level systems in one lab

- **Where:** `InversionDetector.jsx` line 46 (`useMastery('order', 5)`), `SchemaClassifier.jsx` line 186 (its own `unlockedLevel`), and the stage types in `VocabExplorer.jsx` and `NoiseFilter.jsx` (`getLevelType`), with per-tier remapping in Noise Filter (`mapStageIndexToOriginal`).
- **What:** the shared engine exists, but only two exercises use it. Others built their own logic for unlocking and tracking levels.
- **Why it matters:** a new contributor cannot tell which pattern to copy, and a bug fixed in the shared engine does not reach the exercises that skipped it.

### Gap 3: Syntactic Rewriter tracks progress in two places

- **Where:** `SyntacticRewriter.jsx` line 1035 (`useMastery('rewrite', 5)`), line 1082 (its own `unlockedMaxLevel`), and line 1523 (`maxLevel={9}` passed to the header).
- **What:** the shared engine counts streaks with a cap of 5, while the component separately unlocks levels 0 to 9.
- **Why it matters:** the two trackers can disagree about where the student is. The level the header shows, the level that is unlocked and the streak count may not match.

### Gap 4: Progress is scattered across storage keys

- **Where:** `VachanaMastery.js` line 16 (`vachana_mastery_progress`), [`VocabExplorer.jsx` reads and writes `tenali_vocab_progress`](https://github.com/vicharanashala/tenali/blob/6e3e7774f9a6151b51c8c25dcfedb564b31ffea6/client/src/vachana/exercises/VocabExplorer.jsx#L359-L389), `NoiseFilter.jsx` line 103 (`tenali_noise_progress`), `SyntacticRewriter.jsx` line 1072 (`vachana_rewrite_points_v...`).
- **What:** at least six different `localStorage` keys hold progress, each in its own format.
- **Why it matters:** there is no single place to read how a student is doing across the lab, so a progress page or a sync to the server would need a custom adapter for each exercise.

### Gap 5: No automated tests for Vachana

- **Where:** a search of the test files in `client/src` for "vachana" finds nothing. The rules live in `VachanaMastery.js` lines 14 and 15.
- **What:** the level-up rule (5 correct in a row) and the level-down rule (3 wrong in a row) are not covered by any test.
- **Why it matters:** these two numbers control every student's progress, and a small edit could change them with nobody noticing.

### Gap 6: Very large files and lint suppressions

- **Where:** `SyntacticRewriter.jsx` (2,856 lines), `SchemaClassifier.jsx` (2,802), `EquationToStory.jsx` (2,785), `VocabExplorer.jsx` (2,239) and `ReadingTraps.jsx` (2,022). Lint suppressions for `NoiseFilter.jsx`, `NotationLiteracy.jsx` and `SyntacticRewriter.jsx` are listed in [`client/eslint-suppressions.json` starting at line 231](https://github.com/vicharanashala/tenali/blob/6e3e7774f9a6151b51c8c25dcfedb564b31ffea6/client/eslint-suppressions.json#L231-L245).
- **What:** question banks sit inside the components, which makes the files huge. Several components also carry known lint problems that were suppressed rather than fixed.
- **Why it matters:** these files are hard to review and hard to edit without breaking something.

### Gap 7: The docs still say 21 exercises

- **Where:** `index.jsx` line 9 and `exercise-references.md` line 3.
- **What:** both say 21 exercises, but `index.jsx` registers 22.
- **Why it matters:** it is minor, but it shows the docs have drifted from the code.

---

## 5. Ideas for the Project

### Idea 1: Give all 14 level-less exercises five levels each

- **What:** turn each single-question exercise into a ladder of 5 levels, with 8 to 12 questions per level.
- **Why:** it fixes Gap 1 and turns the lab from a demo into something a student can work through. The existing question becomes part of a middle level, so nothing is thrown away.
- **How:** each exercise gets its own bank file. The component picks a random question for the current level and avoids repeating the last one, as `getNextQuestion` already does for Inversion Detector. For Translate English to Math, the ladder would go from "5 more than x", to the subtraction-order trap ("5 less than x"), to full one-variable equations. The ladders for the other 13 are written in the companion SRS.

### Idea 2: Make the shared engine the default for new work

- **What:** every new or updated exercise uses `useMastery` and `MasteryLevelHeader`, with the maximum level declared once.
- **Why:** it addresses Gap 2 without breaking exercises that already work. The six exercises with their own level systems stay as they are until their owners decide to move them.
- **How:** write the pattern into `HOWTO_EXTEND.md` with one reference exercise, so the next contributor can copy it.

### Idea 3: Move question banks out of the components

- **What:** put each exercise's questions in a separate file such as `exercises/banks/dissectorBank.js`.
- **Why:** it addresses Gap 6. A bank can then be reviewed on its own, which matters because the new levels will add hundreds of questions.
- **How:** the component imports the bank and only handles display and answers.

### Idea 4: Pick one source of truth for Syntactic Rewriter

- **What:** decide whether the streak tracker or the unlock tracker decides the student's level, and make the header read from that one.
- **Why:** it addresses Gap 3.
- **How:** this needs a conversation with whoever owns that file before any code changes.

### Idea 5: Add unit tests for the mastery rules

- **What:** a small test file for `processMasteryAnswer` in `VachanaMastery.js`.
- **Why:** it addresses Gap 5 and protects the 5-up and 3-down rule.
- **How:** cover five correct answers raising a level, three wrong answers lowering it, Level 1 never dropping below 1, and the mastered state at the top level. The repo already uses Vitest, as `CONTRIBUTING.md` describes.

---

## 6. Your Contribution

I reviewed all 22 Vachana exercises and documented which ones have levels, which progress rules they use, and where they save progress. That review identified 14 exercises with one fixed question each and the code gaps listed in Section 4.

I also wrote a companion design document, **Vachana Literary Lab: Level System SRS**, with proposed ladders for the 14 exercises, requirements, and acceptance criteria. The design calls for five levels per exercise, at least eight questions per level, feedback after every answer, and progress saved in the browser.

Link: [Vachana Literary Lab: Level System SRS](./VACHANA-LEVEL-SYSTEM-SRS.md)

**Next step:** Sentence Dissector is the proposed pilot. I’ll use the shared mastery engine for the pilot and leave the six exercises with independent level systems unchanged. I’ll confirm the scope and tracker issue with the maintainers before starting the first code PR.
