# Vachana Literary Lab: Level System SRS

**Project:** Tenali — Vachana Literary Lab  
**Contributor:** Bhoomika Agarwal ([bhoomika0910](https://github.com/bhoomika0910))  
**Document version:** 1.0  
**Date:** 18 December 2026  
**Status:** Proposed specification for maintainer and subject review  
**Repository:** [vicharanashala/tenali](https://github.com/vicharanashala/tenali)

> This is a new proposal based on the onboarding audit, not a recovered copy of the previously mentioned SRS. Level designs, examples, and implementation choices below require review. They do not claim that the features or question banks have already been implemented.

## 1. Purpose and background

Vachana helps students understand the language used in mathematics: identifying quantities and relationships, translating text into expressions, and communicating mathematical ideas. The onboarding audit identified 14 exercises that had one fixed question and no level system at the reviewed revision. A single question provides little practice or progression.

This specification proposes a consistent, gradual level system for those 14 exercises. It defines learning objectives, a five-level ladder for each exercise, shared functional requirements, acceptance criteria, and a pilot implementation plan. It is intended for students, contributors, maintainers, and subject reviewers.

**Audit baseline:** The onboarding document refers to source revision [`6e3e7774f9a6151b51c8c25dcfedb564b31ffea6`](https://github.com/vicharanashala/tenali/tree/6e3e7774f9a6151b51c8c25dcfedb564b31ffea6). The repository and branch state must be checked again before implementation; this document does not assert that current code still matches that snapshot.

## 2. Scope

### 2.1 In scope

- Five proposed levels each for Sentence Dissector, Translate English to Math, Story Weaver, Dependency Graph, Readability Analyzer, Pronoun Resolver, Jumbled Words, Paraphrase Matcher, Logical Modifiers, Numberless Problems, Goal-State Predictor, Visual-to-Narrative, Root Decoder, and Concept Simplification.
- A separately reviewable bank of **at least 8 questions per level**, with 12 per level as a content target: at least 40 per exercise and 560 across all 14. The 12-question target would be 840 in total. These are future content targets; the examples in this SRS are illustrations, not complete banks.
- Reuse of the project's shared mastery and header components where appropriate, clear feedback with explanations, browser-local progress, and tests.
- A Sentence Dissector pilot first, followed by phased work after maintainer agreement.

### 2.2 Out of scope for this proposal

- Migrating or redesigning the eight exercises identified by the onboarding audit as already having levels. In particular, resolving Syntactic Rewriter's separate trackers is a distinct decision.
- Server-side question generation, accounts, cross-device synchronisation, teacher dashboards, automated grading of unrestricted writing, and learner analytics.
- Claiming the entire rollout is assigned, approved, implemented, or released.

## 3. Users, assumptions, and dependencies

| Item | Description |
| --- | --- |
| Learner | A student practising mathematical reading and communication independently. Instructions and feedback should use age-appropriate, clear language. |
| Contributor | Creates and tests the exercise UI and reviewed question banks. |
| Maintainer | Reviews scope, implementation pattern, integration, and pull requests. |
| Subject reviewer | Checks accuracy, uniqueness of answers, language, and level suitability. |
| Platform | Existing React/Vite client and Vachana exercise structure, as recorded in the onboarding audit. No backend change is required for the proposed pilot. |
| Existing mastery | Audit reports `useMastery(exerciseId, maxLevel)`, `MasteryLevelHeader`, five consecutive correct answers to advance, three consecutive incorrect answers to step down, and browser storage. Verify actual signatures, boundary behaviour, and storage handling on the target branch before coding. |
| Progress | Browser-local storage is a proposed first release; it does not sync between browsers or devices and can be lost if browser data is cleared. |
| Approval | Five levels, thresholds, content formats, exercise ownership, accessibility expectations, and local-only storage remain subject to maintainer review. |

## 4. Learning and product goals

1. Give learners repeated practice that increases in linguistic and reasoning complexity.
2. Show an understandable question, answer action, result, and explanation on every attempt.
3. Adjust difficulty using a consistent mastery pattern and restore saved progress where storage is available.
4. Keep question content separate from display logic so reviewers can inspect and improve it.
5. Establish a tested pilot pattern that other contributors can reuse.

## 5. Shared functional requirements

All requirements below are proposed for each converted exercise unless explicitly limited.

| ID | Requirement | Acceptance measure |
| --- | --- | --- |
| FR-01 | Present a learner-facing objective, current level (1–5), question, and clear input/check action. | A learner can identify the task and submit an answer at every level. |
| FR-02 | Provide five distinct difficulty levels. | Bank validation finds five non-empty levels with at least eight valid, reviewed items each. |
| FR-03 | Separate banks from exercise UI using a format agreed in the pilot. Give every question a unique stable ID, prompt, answer/accepted alternatives, and explanation; add options or other fields as needed. | Bank can be imported independently; validation finds no duplicate IDs or missing required fields. |
| FR-04 | Present questions from the active level, select another after feedback, and avoid immediately repeating the last question when at least two valid questions exist. | Across level changes, the next item belongs to the new active level; repeated selection never produces the same item twice consecutively when alternatives exist. |
| FR-05 | Check one completed submission once. Prevent empty or incomplete responses from being recorded as incorrect, and prevent repeated check clicks from counting the same attempt more than once. | Blank/incomplete submission shows an instruction and leaves mastery unchanged; multiple checks for one submission record one attempt. |
| FR-06 | After a valid answer, show correct/incorrect feedback and a concise explanation of the intended reasoning. Permit the learner to continue after reading it. | Both correct and incorrect attempts show a specific explanation before advancing to another question. |
| FR-07 | Reuse `useMastery` and `MasteryLevelHeader` where compatible. Configure one maximum level of 5 and use one authoritative progress state for each converted exercise. | UI, active bank, and saved state agree on the exercise and level. No parallel custom level counter drives progression. |
| FR-08 | On five consecutive correct answers advance one level; on three consecutive incorrect answers move down one level, bounded by levels 1 and 5. An opposite result breaks the previous streak. | Transition tests pass for mixed sequences and both bounds. Any mismatch with the existing engine is reported and resolved with maintainers before changing shared behaviour. |
| FR-09 | At level 5, show a clear completion/mastery indication after the qualifying correct streak, without advancing to a nonexistent level. | A learner receives a completion indication and remains at level 5. Whether mastery persists after later errors must be agreed with maintainers. |
| FR-10 | Persist and restore each exercise's progress through the project's existing browser-local progress mechanism. | After a valid attempt and reload in the same browser, the saved level and other engine-supported progress values are restored. Different exercise IDs do not overwrite each other. |
| FR-11 | Handle unavailable, corrupt, or cleared browser storage without crashing. | The exercise remains usable with a sensible initial state and communicates when progress cannot be saved. Recovery must not erase unrelated data. |
| FR-12 | Support keyboard operation, visible focus, readable labels, and feedback that does not rely on colour alone. Follow the project's applicable accessibility conventions. | A keyboard-only learner can complete a question, discover the result, and proceed; labels and result text are present in both themes. |
| FR-13 | Work at phone and desktop widths and in light and dark themes. | At a 320 CSS-pixel-wide viewport and a standard desktop viewport, all controls and feedback remain usable without page-level horizontal scrolling. |
| FR-14 | A subject reviewer checks answer keys, distractors, explanations, terminology, accessibility of visual prompts, and level placement before the relevant bank is merged. | Each exercise PR records the reviewer or review outcome and any unresolved content issue. |
| FR-15 | When reasonable, retain the existing prototype question in a suitable level after correctness and pedagogical review. | The PR identifies the question's placement or explains why it was revised or excluded. |

**Transition example:** From level 2, the sequence correct, correct, incorrect, correct, correct, correct, correct, correct moves to level 3 on the final answer. From level 1, three incorrect answers leave the learner at level 1. At level 5, the learner cannot advance to level 6. The exact treatment of counters after a boundary event must match the verified shared engine or be explicitly agreed before implementation.

**Selection and grading:** Selection is random among eligible questions, excluding the immediately previous question when possible. A question may reappear later. On a level transition, select the next question from the resulting level. Each item's answer format determines validation. For free-form algebra, do not claim general equivalence unless a verified equivalent-expression checker exists: use reviewed fixed options or a documented set of accepted responses for the pilot. For writing tasks, use selected answers, structured ordering, or reviewed accepted responses; do not mark open-ended prose automatically without an agreed rubric and reliable checker.

## 6. Level ladders for the 14 exercises

Each ladder defines the intended learning progression, not the full content bank. Level 5 increases language or reasoning complexity without requiring unsupported grading. Difficulty and curriculum alignment should be reviewed before content is finalised. Illustrative examples are proposals and may be refined for consistency with the existing exercise UI.

### 6.1 Sentence Dissector

**Objective:** Identify the parts of a mathematical word problem, including relevant quantities, relationships, and the unknown. **Proposed format:** select or label parts of a sentence from provided options.

| Level | Learner task | Example prompt → expected identification |
| --- | --- | --- |
| 1 | Identify one stated quantity in a short sentence. | “Mira has 4 pencils.” → quantity: 4 pencils. |
| 2 | Identify two quantities and their associated objects. | “Mira has 4 pencils and 2 pens.” → 4 pencils; 2 pens. |
| 3 | Identify a starting amount, change, and unknown. | “Mira has 4 pencils and gets 2 more. How many now?” → start 4; change +2; unknown final count. |
| 4 | Separate relevant and irrelevant information. | “Mira has 4 pencils and a blue bag; she gets 2 pencils. How many pencils now?” → 4 and 2 matter; bag colour does not. |
| 5 | Label quantities and relationships across two linked sentences. | “Mira has 4 pencils. Ravi has 3 more pencils than Mira. How many does Ravi have?” → Mira 4; Ravi = Mira + 3; unknown Ravi's count. |

**Exercise acceptance:** For every item, the selected labels match a reviewed answer key. Level 4 and 5 explanations identify why the extra detail or relationship matters. The pilot's first PR covers all five levels and the bank minimum unless maintainers agree a smaller explicit pilot.

### 6.2 Translate English to Math

**Objective:** Translate word phrases and statements into mathematical expressions or equations. **Format:** select a matching expression/equation or enter an accepted form.

| Level | Learner task | Example → expected answer |
| --- | --- | --- |
| 1 | Translate one addition or multiplication phrase. | “5 more than x” → `x + 5`. |
| 2 | Handle subtraction and division order. | “5 less than x” → `x - 5`. |
| 3 | Translate two operations using grouping. | “Twice the sum of x and 3” → `2(x + 3)`. |
| 4 | Translate a one-variable equality. | “Three more than x is 11” → `x + 3 = 11`. |
| 5 | Translate a comparison with grouping into an equation. | “Twice the sum of x and 3 equals 14” → `2(x + 3) = 14`. |

**Exercise acceptance:** Reviewed alternatives handle equivalent forms intentionally; subtraction-order distractors are explained. Equation-writing questions grade translation, not whether the learner solves the equation.

### 6.3 Story Weaver

**Objective:** Arrange provided story statements into a coherent mathematical problem. **Format:** reorder labelled statements using accessible controls.

| Level | Learner task | Example → expected ordering |
| --- | --- | --- |
| 1 | Put a starting situation before its question. | A “How many apples does Ana have?” B “Ana has 3 apples.” → B, A. |
| 2 | Order a start, a change, and a question. | “starts with 3” / “gets 2” / “how many now?” → start, change, question. |
| 3 | Order two explicitly sequenced changes. | “starts with 3” / “then gets 2” / “after that gives away 1” / question → that order. |
| 4 | Place a dependent statement after the quantity it references. | “Sam has 4” / “Ria has 2 more than Sam” / “How many does Ria have?” → that order. |
| 5 | Order a multi-step problem with explicit temporal and reference cues. | “starts with 10” / “first gives away 2” / “then doubles what remains” / “how many now?” → that order. |

**Exercise acceptance:** Every item has one justified order, or explicitly lists all acceptable orders. Reordering is possible by keyboard, and the explanation describes sequence cues.

### 6.4 Dependency Graph

**Objective:** Identify which quantities must be known before another quantity can be found. **Format:** select directed relationships or order given calculation steps; arrows mean “needed to determine.”

| Level | Learner task | Example → expected dependency |
| --- | --- | --- |
| 1 | Identify a single prerequisite. | “Perimeter = 4 × side.” → side → perimeter. |
| 2 | Identify two inputs to one result. | “Total cost = price × quantity.” → price → total; quantity → total. |
| 3 | Identify a short chain. | “A = 3 + 2; B = A × 4.” → A → B. |
| 4 | Distinguish relevant from unrelated inputs. | “Area = length × width; colour is red.” → length and width → area; colour has no edge. |
| 5 | Identify multiple dependencies over two steps. | “Subtotal = price × count; total = subtotal + fee.” → price and count → subtotal; subtotal and fee → total. |

**Exercise acceptance:** Graph edges have unambiguous direction, and an accessible text-based alternative is provided for selecting or reading relationships.

### 6.5 Readability Analyzer

**Objective:** Recognise wording that makes a maths problem clear and unambiguous. **Format:** choose the clearer of reviewed alternatives or identify a specified ambiguity; this is not an automatic readability-score engine.

| Level | Learner task | Example → expected answer |
| --- | --- | --- |
| 1 | Choose a clear sentence over an incomplete one. | “There are 3 red balls.” vs “There are red.” → first. |
| 2 | Identify a missing unit. | “A ribbon is 5 long.” → the unit of length is missing. |
| 3 | Identify an unclear pronoun. | “Ria met Ana. She has 3 coins.” → “she” could mean Ria or Ana. |
| 4 | Choose wording that states a comparison direction. | “Ria has 3 more coins than Ana” vs “Ria and Ana differ by 3 coins” when asked who has more → first. |
| 5 | Choose a complete, unambiguous two-step prompt. | “A box has 8 pens. Remove 2, then add 3. How many remain?” → clearer than “Change 8 pens by 2 and 3. How many?” |

**Exercise acceptance:** Each item identifies a precise clarity issue and offers one defensible answer or explicit accepted alternatives; linguistic style alone is not treated as an error.

### 6.6 Pronoun Resolver

**Objective:** Connect pronouns and reference phrases to their intended people or quantities. **Format:** choose a referent from provided options.

| Level | Learner task | Example → expected referent |
| --- | --- | --- |
| 1 | Resolve a pronoun with one named person. | “Asha has 3 books. She gets 2 more.” → she = Asha. |
| 2 | Resolve a plural reference to a group. | “Asha and Dev have 3 books each. They get one each.” → they = Asha and Dev. |
| 3 | Resolve a reference to a named object. | “There is a basket with 4 apples. The basket is emptied.” → the basket = the named basket. |
| 4 | Distinguish a referenced quantity from a person. | “Asha has 3 pencils. Dev has twice that number.” → that number = 3 pencils. |
| 5 | Resolve a reference across multiple sentences using explicit cues. | “Asha has 3 pencils. Dev has 2 more than Asha. Dev gives one of his pencils away.” → his = Dev's. |

**Exercise acceptance:** Prompts avoid ambiguous references unless the explicit question is to identify ambiguity; feedback explains the textual cue.

### 6.7 Jumbled Words

**Objective:** Order words into a meaningful mathematical statement. **Format:** order supplied word tiles with keyboard-accessible controls.

| Level | Learner task | Example → accepted sentence |
| --- | --- | --- |
| 1 | Order a short numerical statement. | `is / 2 / even` → “2 is even.” |
| 2 | Order a basic arithmetic statement. | `plus / 3 / 2 / is / 5` → “3 plus 2 is 5.” |
| 3 | Order a comparison statement. | `is / 5 / than / 3 / greater` → “5 is greater than 3.” |
| 4 | Order a statement containing an operation on a variable. | `of / x / double / is / 2x / the` → “The double of x is 2x.” |
| 5 | Order a sentence with grouping. | `twice / is / sum / 2(x + 3) / the / of / x / and / 3` → “Twice the sum of x and 3 is 2(x + 3).” |

**Exercise acceptance:** Tile order is validated against every reviewed valid arrangement; punctuation and capitalisation do not make a semantically correct ordered answer fail.

### 6.8 Paraphrase Matcher

**Objective:** Recognise mathematical statements that have the same meaning. **Format:** choose a matching paraphrase from reviewed options.

| Level | Learner task | Example → match |
| --- | --- | --- |
| 1 | Match a simple addition phrase. | “Add 3 to x” → “3 more than x.” |
| 2 | Match a directional comparison. | “x is 3 more than y” → “y is 3 less than x.” |
| 3 | Match a multiplication phrase. | “Twice x” → “2 multiplied by x.” |
| 4 | Match an inequality with inclusive wording. | “At least 5” → “5 or more.” |
| 5 | Match a grouped multi-operation phrase. | “Twice the sum of x and 3” → “Multiply the sum of x and 3 by 2.” |

**Exercise acceptance:** Exactly one option per item matches the full meaning, including order, grouping, and inclusive/exclusive boundaries. Feedback distinguishes the closest distractor.

### 6.9 Logical Modifiers

**Objective:** Interpret terms such as “all,” “some,” “not,” “at least,” and “at most.” **Format:** select the statement or value satisfying a condition.

| Level | Learner task | Example → expected answer |
| --- | --- | --- |
| 1 | Identify negation. | “Choose a number that is not even: 2, 3, 4.” → 3. |
| 2 | Interpret “all” or “some” in a concrete set. | “Set {2, 4, 5}: are all numbers even?” → no. |
| 3 | Apply an inclusive lower bound. | “At least 5: which fits, 4 or 5?” → 5. |
| 4 | Apply an inclusive upper bound and distinguish it from a strict bound. | “At most 5: which does not fit, 5 or 6?” → 6. |
| 5 | Combine two logical conditions. | “Choose a whole number greater than 3 and less than 5.” → 4. |

**Exercise acceptance:** Each option set has the stated number of valid answers; inclusive endpoints and combined conditions are explained.

### 6.10 Numberless Problems

**Objective:** Reason about relationships and operations without depending on numerical calculation. **Format:** choose a relationship or operation based on a numberless story.

| Level | Learner task | Example → expected answer |
| --- | --- | --- |
| 1 | Identify an increase. | “A basket has apples. More apples are added.” → the count increases. |
| 2 | Identify an operation for a change. | “Some apples are taken away.” → subtraction. |
| 3 | Match equal groups to multiplication. | “Several bags have the same number of apples. Find all apples.” → multiply bags by apples per bag. |
| 4 | Identify a comparison relationship. | “Asha has more coins than Dev. What compares their amounts?” → difference between the counts. |
| 5 | Identify a two-step relationship. | “Equal numbers of apples are in several bags; then some apples are removed. Find what remains.” → multiply, then subtract. |

**Exercise acceptance:** The expected operation follows from explicitly stated relationships; explanations describe why it applies, without inventing missing values.

### 6.11 Goal-State Predictor

**Objective:** Determine a resulting state or the next step from stated operations. **Format:** choose a state or structured sequence.

| Level | Learner task | Example → expected answer |
| --- | --- | --- |
| 1 | Predict the result of one addition. | “Start at 3; add 2.” → 5. |
| 2 | Predict the result of one subtraction. | “Start at 7; remove 3.” → 4. |
| 3 | Apply two ordered operations. | “Start at 4; add 2; double.” → 12. |
| 4 | Work backwards from a stated goal. | “After adding 3, the result is 8. Start?” → 5. |
| 5 | Select a sequence meeting a goal. | “Start 4, goal 10. Choose: add 1 then double; or double then add 1.” → add 1 then double. |

**Exercise acceptance:** Feedback shows the intermediate state or inverse step; prompts supply enough information for a unique chosen answer.

### 6.12 Visual-to-Narrative

**Objective:** Match a mathematical visual representation to a precise written description. **Format:** accessible text-described visual and reviewed multiple-choice narratives.

| Level | Learner task | Example visual description → matching narrative |
| --- | --- | --- |
| 1 | Describe a single group. | “Three red circles” → “There are 3 red circles.” |
| 2 | Describe two groups and their total. | “2 blue circles and 3 red circles” → “There are 5 circles altogether.” |
| 3 | Describe equal groups. | “3 groups of 2 dots” → “There are 3 groups with 2 dots each.” |
| 4 | Describe a comparison. | “A bar for A is 5 units; B is 3 units” → “A is 2 units longer than B.” |
| 5 | Describe an ordered change shown visually. | “5 dots, then 2 added, then 1 crossed out” → “Start with 5, add 2, then remove 1.” |

**Exercise acceptance:** A non-visual equivalent conveys the same information without revealing the selected answer; colour is never the only distinguishing feature. Alternatives do not add unsupported facts.

### 6.13 Root Decoder

**Objective:** Recognise how selected mathematical word parts help explain mathematical terms. **Format:** match a reviewed term or part with its meaning; etymology and exceptions need subject review.

| Level | Learner task | Example → intended match |
| --- | --- | --- |
| 1 | Recognise a familiar numerical prefix. | `tri-` in triangle → three. |
| 2 | Match another prefix to its number. | `bi-` in bicycle → two. |
| 3 | Connect a prefix to a mathematical term. | `penta-` in pentagon → five; a pentagon has five sides. |
| 4 | Distinguish similar numerical prefixes. | Which prefix refers to six: `hexa-` or `penta-`? → `hexa-`. |
| 5 | Use a prefix plus a definition to decode a term. | “A hexagon is a polygon with six sides. What does `hexa-` indicate here?” → six. |

**Exercise acceptance:** Each term and explanation is fact-checked; the task does not imply every word containing the same letters has the same origin or meaning.

### 6.14 Concept Simplification

**Objective:** Select a clear, accurate simpler explanation of a mathematical idea. **Format:** choose among reviewed paraphrases, not automatically graded open prose.

| Level | Learner task | Example → expected explanation |
| --- | --- | --- |
| 1 | Recognise a simple operation. | “Addition” → combining amounts to find a total. |
| 2 | Explain equal parts. | “One half of a shape” → one of two equal parts. |
| 3 | Simplify a comparison term. | “Difference between two numbers” → the result of subtracting one from the other. |
| 4 | Interpret a relationship in everyday language. | “y is twice x” → y is 2 times x. |
| 5 | Select an accurate explanation of a combined expression. | `2(x + 3)` → add 3 to x, then multiply the result by 2. |

**Exercise acceptance:** Correct options preserve the mathematical meaning; distractors target a specific misconception and explanations clarify why it is wrong.

## 7. Question-bank and interface design

The following is an illustrative content contract. A concrete schema should be confirmed during the pilot; different exercise interactions may require different fields.

```js
{
  id: 'dissector-l1-001',
  level: 1,
  prompt: 'Mira has 4 pencils. Which quantity is stated?',
  interaction: 'single-choice',
  options: [
    { id: 'a', text: '4 pencils' },
    { id: 'b', text: '4 pens' }
  ],
  correctOptionId: 'a',
  explanation: 'The sentence states that Mira has 4 pencils.'
}
```

- IDs must remain stable after release so changes can be traced; format and field names are examples, not current APIs.
- Banks should support additional answer formats such as ordered IDs, several accepted orders, or structured selections. Each format needs its own explicit validator and tests.
- Every option must be labelled independently of its position. Shuffle only if answer references remain stable and accessible.
- When a bank is empty, invalid, or missing the active level, show a recoverable error rather than recording an attempt or silently choosing a different level.
- Existing question content should be reviewed for correctness, level placement, and compatibility before reuse.

## 8. Non-functional requirements and constraints

| ID | Area | Proposed requirement |
| --- | --- | --- |
| NFR-01 | Accessibility | FR-12 and FR-13 apply to questions, feedback, ordering, and graph interactions. Content with diagrams must have an equivalent textual representation. |
| NFR-02 | Usability | Explanations use plain language and remain visible until the learner chooses to continue. |
| NFR-03 | Privacy | The proposed client-side design does not add a new backend or transmit answer history. Browser storage is not a secure or cross-device record. |
| NFR-04 | Maintainability | Keep content in reviewable bank files and reuse existing mastery logic rather than copying it. Document the agreed extension pattern. |
| NFR-05 | Compatibility | Preserve existing routes, unrelated exercises, and their progress. Do not change existing shared-engine behaviour or migrate storage without maintainer approval and regression tests. |
| NFR-06 | Reliability | Invalid content or blocked storage must not crash the exercise or be treated as a learner's incorrect answer. |
| NFR-07 | Testability | Separate bank validation and answer checking enough to test them; exercise behaviour should be verifiable through the UI. |

## 9. Acceptance tests

| Test | Given / When | Expected result | Requirements |
| --- | --- | --- | --- |
| AT-01 Bank coverage | Validate each completed exercise's bank. | Exactly five represented levels; at least eight valid, uniquely identified questions at each level; required answers and explanations exist. | FR-02, FR-03 |
| AT-02 Basic attempt | Submit a valid correct answer, then an incorrect answer on separate questions. | Each is counted once, feedback identifies the result, and the explanation is shown. | FR-05, FR-06 |
| AT-03 Invalid submission | Submit a blank or incomplete answer. | Instruction appears; no feedback marks it incorrect and no mastery state changes. | FR-05 |
| AT-04 Promotion | Starting at level 2 with no streak, answer five questions correctly in succession. | Level becomes 3 and the next question comes from level 3. | FR-04, FR-08 |
| AT-05 Demotion and lower bound | At level 2 submit three wrong answers; repeat at level 1. | First sequence moves to level 1; second leaves level at 1. | FR-08 |
| AT-06 Streak reset | Answer correctly twice, incorrectly once, then correctly four times. | The student does not advance on the fourth new correct answer; a fifth is needed. | FR-08 |
| AT-07 Upper bound | At level 5 answer correctly five times in a row. | A mastery/completion indication appears; level remains 5. | FR-09 |
| AT-08 Progress | Answer and reload in the same browser; open a second converted exercise. | Supported saved progress is restored; the two exercises do not overwrite each other. | FR-10 |
| AT-09 Storage failure | Block or corrupt the exercise's stored value and open the exercise. | It remains usable, uses a safe state, and communicates any inability to save. | FR-11 |
| AT-10 Repetition and level selection | Request consecutive questions when at least two are available, including following a transition. | The previous question is not immediately repeated; each next question belongs to the active level. | FR-04 |
| AT-11 Keyboard and responsive use | Complete one question using only keyboard at 320 CSS pixels in both themes. | All controls, focus, feedback, and next action are visible and usable. Repeat for each distinct interaction type. | FR-12, FR-13 |
| AT-12 Content review | Have a subject reviewer inspect each full bank before its PR merges. | Correct answers, alternatives, explanations, difficulty, and visual descriptions are approved or corrections made. | FR-14 |
| AT-13 Invalid bank | Make a required active-level bank invalid in a test fixture. | A recoverable error appears; no incorrect attempt is recorded. | NFR-06 |
| AT-14 Integration | Run the repository's documented test and lint commands and inspect existing routes and exercises. | Required checks pass; no unrelated exercise or progress regression is observed. | NFR-05, NFR-07 |

Automated tests should cover the shared mastery rules and boundaries, per-format answer checking, bank validation, storage recovery, and a representative exercise interaction. Browser verification should cover all five levels, light/dark themes, small and desktop widths, and keyboard use. Confirm the actual scripts and test runner in the target branch; `npm run lint` is the command noted in the onboarding plan.

## 10. Delivery plan

| Phase | Proposed work | Exit condition |
| --- | --- | --- |
| 0 — Confirm scope | Recheck target branch and source, confirm exercise ownership, mastery behaviour, browser storage, content format, and pilot scope with maintainers. | Maintainer agrees on the pilot and any related tracking issue. |
| 1 — Sentence Dissector pilot | Implement the agreed level integration, reviewed five-level bank, accessible interaction, persistence and relevant automated tests. Document the reusable pattern. | Pilot PR passes agreed checks and content review; maintainer accepts the pattern. |
| 2 — First-screen exercises | Propose Translate English to Math, Story Weaver, Dependency Graph, Readability Analyzer, and Pronoun Resolver in small reviewable PRs. | Each exercise independently meets its agreed acceptance criteria. |
| 3 — Remaining exercises | Propose the remaining eight exercises in manageable PRs, subject to ownership and prioritisation. | Each accepted exercise independently meets its agreed acceptance criteria. |

The complete 14-exercise programme is a proposed direction, not a commitment that one contributor will implement every exercise. The pilot and subsequent work may be reprioritised after review.

## 11. Risks and review decisions

| Topic | Risk or open question | Proposed resolution |
| --- | --- | --- |
| Current source | The onboarding audit may not match the current target branch. | Inspect the branch and actual exercise components before implementation. |
| Mastery details | Actual streak resets, top-level mastery, hook API, or storage behaviour may differ from this proposal. | Compare against `VachanaMastery.js`; agree any shared changes before coding. |
| Level and threshold choice | Five levels and 5-up/3-down progression may not suit every exercise. | Have maintainers and subject reviewers approve the thresholds and ladders. |
| Local-only progress | Data may be lost on clearing storage or changing device. | Start with local progress if approved; server sync is a separately scoped future decision. |
| Content volume | At least 560 items require substantial authoring and quality review. | Deliver per exercise, beginning with the pilot; obtain subject review before merge. |
| Ambiguous or equivalent answers | Valid responses could be marked wrong. | Use unambiguous prompts and explicitly accepted alternatives; defer unrestricted automatic evaluation. |
| Ownership | Exercises may already be assigned or in progress. | Confirm ownership before opening implementation PRs. |
| Storage and existing progress | Shared keys or changes could affect other exercises. | Use unique exercise IDs, preserve existing data, and add regression checks. |
| Visuals and interactions | Graphs, sorting, and images may exclude keyboard or non-visual users. | Specify and test accessible alternatives in each exercise's PR. |
| Mastery after completion | The intended effect of later incorrect answers on a completed level is unclear. | Confirm with maintainers and test the agreed behaviour. |

## 12. References

1. Tenali repository: <https://github.com/vicharanashala/tenali>.
2. Contributor onboarding document, `Ideas/ONBOARDING-Bhoomika-Agarwal.md`: audit of Vachana exercises and the initial contribution proposal. The copy consulted for this specification describes the audit at revision `6e3e7774f9a6151b51c8c25dcfedb564b31ffea6`.
3. Proposed implementation touchpoints to verify in the current repository: `client/src/vachana/VachanaMastery.js`, `MasteryLevelHeader.jsx`, `client/src/vachana/exercises/`, and `client/src/vachana/exercise-references.md`.
