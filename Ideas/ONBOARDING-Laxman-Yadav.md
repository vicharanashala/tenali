# Onboarding Document: Laxman Yadav

**Project:** Tenali — Adaptive Mathematics Learning Platform

**Author:** Laxman Yadav ([@laxman-y](https://github.com/laxman-y))

**Contribution period:** October 2026 – Present

**Onboarding submission:** December 2026

**Repository:** [vicharanashala/tenali](https://github.com/vicharanashala/tenali)

**Repository state reviewed:** `main` at commit `bc385e00`

**Contribution area:** Frontend Component Extraction and Refactoring

---

## 1. What is Tenali?

Tenali is an open-source educational platform designed to help students understand and practise mathematics through interactive activities.

Traditional mathematics learning often depends on textbooks, fixed exercises and repeated assessments. These approaches may not always address the individual learning needs of students.

Tenali addresses this problem by combining dynamically generated mathematical questions, adaptive difficulty, interactive visualizations, explanations and game-based learning.

The platform primarily serves school students, educators and independent learners. Its mathematical content ranges from fundamental arithmetic to advanced topics such as calculus and linear algebra.

Students can practise according to their current understanding rather than following the same difficulty level as every other learner.

The platform also provides an opportunity for student developers to contribute to a real-world open-source educational application.

## 2. What do you understand by Tenali (as a system)?

Tenali is a full-stack web application in which the frontend, backend and database work together to provide an interactive learning experience.

### Main users

- **Students:** Practise mathematics, explore concepts, participate in battles and track learning progress.

- **Educators:** Use the available mathematical content and interactive learning activities.

- **Contributors:** Improve existing functionality, fix defects and develop new features.

- **Maintainers:** Review contributions, maintain code quality and manage deployment.

### Main system components

- Mathematical puzzle modules.

- Adaptive difficulty system.

- Interactive learning and visualization modules.

- Battle Arena multiplayer system.

- Programming playground.

- Authentication and session management.

- XP, hints and reward system.

- Learning progress and mastery tracking.

### High-level architecture

```text
                 Student
                    |
                    v
          React Frontend (Vite)
                    |
          HTTP API / Socket.IO
                    |
                    v
          Node.js / Express Server
             |       |       |
             v       v       v
          Puzzle    Auth   Learning
          Routes           Services
             |       |       |
             +-------+-------+
                     |
                     v
                  MongoDB
```

### Question generation and evaluation

A typical puzzle workflow operates as follows:

1. The learner selects a mathematical topic.

2. The frontend requests a question from the corresponding backend API.

3. The backend generates or retrieves a question according to the applicable difficulty.

4. The frontend displays the question.

5. The learner submits an answer.

6. The backend evaluates the submitted answer.

7. The frontend displays the result and updates the learning session.

8. The learner can request hints or explanations where supported.

9. The adaptive difficulty mechanism adjusts subsequent practice.

The standard puzzle API follows a route structure such as:

```text
GET  /<type>-api/question
POST /<type>-api/check
```

Mathematical explanations are supported through `server/explanations.js`.

The platform also supports guest learning and authenticated users. Authentication allows the system to associate supported progress and rewards with a learner's account.

## 3. Current State of the Repository — What Has Been Done So Far

### Technology stack

| Layer | Technology |
|---|---|
| Frontend | React 19, JavaScript, JSX, CSS |
| Frontend tooling | Vite 8 |
| Backend | Node.js 20+, Express 5 |
| Database | MongoDB and Mongoose |
| Real-time communication | Socket.IO 4 |
| Authentication | JWT and bcrypt |
| Visualization | Three.js, Mafs and SVG |
| Code quality | ESLint |
| Testing | Automated frontend and backend tests |
| CI/CD | GitHub Actions |
| Deployment | VPS, Nginx and systemd |

### Existing functionality

According to the project README, Tenali provides:

- 93 distinct puzzle API route pairs.

- 69 topic nodes in the prerequisite graph.

- 101 entries in the home-screen tile registry.

- Adaptive mathematical practice.

- Interactive concept learning.

- Step-by-step mathematical explanations.

- Real-time multiplayer battles.

- A programming playground supporting multiple programming languages.

- Guest and authenticated learning.

- XP, hints, rewards and progress tracking.

- Guided learning journeys.

- Multilingual interface support.

The puzzle, topic and tile counts represent different parts of the system and should not be treated as interchangeable.

### Repository organization

```text
tenali/
├── client/
│   └── src/
│       ├── App.jsx
│       ├── apps/
│       ├── components/
│       ├── features/
│       ├── hooks/
│       ├── lib/
│       └── data/
├── server/
│   ├── index.js
│   ├── auth.js
│   ├── explanations.js
│   ├── progress.js
│   ├── routes/
│   ├── models/
│   ├── lib/
│   └── lil/
├── Ideas/
├── docs/
└── README.md
```

The backend already organizes several mathematical domains into separate route modules, including arithmetic, algebra, geometry, calculus and statistics.

The frontend is also undergoing modularization. The `client/src/apps/` directory provides a dedicated location for components extracted from `App.jsx`.

### Deployment model

Contributor pull requests target the `main` branch, which is deployed at:

https://tenali.fun/summership/

The root website uses the separate `tenali-root` branch. Updates to that branch are managed through the maintainer-controlled release process.

## 4. Gaps Observed in the Code

The following observations are based on the reviewed repository state and practical component extraction work.

### 4.1 Large monolithic frontend file

**Where:** `client/src/App.jsx`

**Relevant source locations:**

| Component | Line |
|---|---:|
| ScaffoldedTablesApp | 1806 |
| LakshyaTablesApp | 3915 |
| App | 42198 |
| Home | 45503 |
| makeMCQuizApp | 54555 |
| makeQuizApp | 55248 |
| ExtendedEuclidApp | 64645 |

**What:**

A substantial number of application components and shared functions remain inside `App.jsx`.

The reviewed version of App.jsx contains tens of thousands of lines of source code, with several independent mathematical application components and shared functions remaining within the same file.

Although several components have already been extracted, many independent mathematical applications still share the same source file.

**Why it matters:**

- Understanding individual components requires navigating a very large file.

- Independent contributions frequently modify the same source file.

- Reviewing and testing individual components becomes more difficult.

- Concurrent pull requests can introduce merge conflicts.

- Component dependencies are harder to identify and maintain.

This problem is directly related to [issue #239](https://github.com/vicharanashala/tenali/issues/239).

### 4.2 Missing XP utility import

**Where:** `client/src/components/HintSystem/useHints.jsx`, lines 60–69.

**What:**

The `useQuizHintsAndXp()` hook imports the following utilities:

```javascript
import { API, setLocalXp } from './hintUtils.js';
```

However, line 62 calls:

```javascript
changeXp(data.totalAward);
```

The `changeXp` function is not imported, declared locally or received as a parameter by the hook.

The corresponding utility already exists in:

```text
client/src/components/HintSystem/hintUtils.js:16
```

During component testing, a runtime error involving the undefined `changeXp` function was observed.

**Why it matters:**

Guest learners may fail to receive their expected local XP update when completing a lesson that awards XP. Since the hook is shared, the problem may affect multiple quiz components.

### 4.3 Shared-file merge conflicts

**Where:**

- `client/src/App.jsx`

- `client/eslint-suppressions.json`

**What:**

Multiple component extraction pull requests modify common import declarations and ESLint suppression entries.

During the rebase of PR #500, an import conflict occurred because another component extraction had already been merged into the upstream branch.

**Why it matters:**

Even when contributors work on different mathematical components, changes to shared files can prevent their pull requests from merging independently.

This increases review effort and requires contributors to coordinate their merge order.

### 4.4 ESLint suppression maintenance

**Where:** `client/eslint-suppressions.json`

**What:**

Moving components between files can make existing ESLint suppression entries outdated.

During PR #500 validation, ESLint reported zero errors but returned a non-zero exit code because obsolete suppression entries remained.

Pruning the obsolete suppressions resolved the lint failure.

**Why it matters:**

- CI checks can fail despite reporting zero lint errors.

- Outdated suppression entries make code-quality results harder to interpret.

- Manual suppression updates can introduce unnecessary merge conflicts.

### 4.5 Dependency maintenance

**Where:**

- `client/package.json`

- `client/package-lock.json`

- `server/package.json`

- `server/package-lock.json`

**What:**

Dependency audit checks associated with PR #500 reported three vulnerabilities in the frontend dependency tree and six vulnerabilities in the backend dependency tree.

The pull request did not modify the dependency manifests or lockfiles relative to the reviewed upstream baseline.

**Why it matters:**

Known dependency vulnerabilities require investigation and controlled maintenance to reduce potential security risks.

These audit findings should be handled separately from component extraction work. Their practical exploitability in Tenali has not been independently established.

## 5. Ideas for the Project

### 5.1 Continue modular frontend development

**What:** Extract remaining independent application components from `App.jsx` into `client/src/apps/`.

**Why:** Reduce frontend complexity and make individual mathematical applications easier to understand, maintain and review.

**How:**

1. Identify the component and its dependencies.

2. Move it into a dedicated JSX file.

3. Preserve its existing mathematical logic and UI behavior.

4. Import the extracted component into `App.jsx`.

5. Preserve navigation and mode registration.

6. Reconcile ESLint suppressions.

7. Run lint checks, production builds and functional tests.

8. Submit focused pull requests according to the maintainer-approved merge order.

This is the primary improvement area of my existing contribution.

### 5.2 Correct guest XP handling

**What:** Import the existing `changeXp` utility into the shared hint hook.

**Why:** Prevent the undefined function error during guest lesson completion.

**How:**

The proposed import is:

```javascript
import { API, setLocalXp, changeXp } from './hintUtils.js';
```

Regression tests should verify guest XP awards, authenticated XP updates and repeated lesson completion.

This is a proposed improvement and has not been implemented or tested as part of my current extraction pull requests.

### 5.3 Improve component-level regression testing

**What:** Add focused tests for independently extracted mathematical applications.

**Why:** Component extraction should not change mathematical correctness or existing learner workflows.

**How:**

Test the applicable behavior of each component, including:

- Question loading.

- Correct and incorrect answer submission.

- Difficulty changes.

- Hints and explanations.

- Lesson completion.

- Replay and reset behavior.

- Navigation.

- Responsive layouts.

Independent components should make these tests easier to organize.

### 5.4 Improve ESLint suppression management

**What:** Maintain suppression entries systematically during component extraction.

**Why:** Prevent obsolete suppressions from causing unexpected CI failures.

**How:**

Follow the maintainer-recommended process:

```bash
npx eslint . --suppress-all
npx eslint . --prune-suppressions
npm run lint
```

Review suppression differences before committing and verify the actual process exit code, rather than relying only on the displayed error count.

Over time, existing lint violations can be addressed through separate, focused improvements.

### 5.5 Maintain dependencies through dedicated updates

**What:** Investigate and resolve dependency audit findings through separate maintenance tasks.

**Why:** Improve application security without mixing dependency upgrades with unrelated frontend refactoring.

**How:**

Review affected packages, determine compatible versions, update dependencies in a dedicated branch and verify the application using automated tests and production builds.

Avoid uncontrolled dependency upgrades that could introduce breaking changes.

## 6. Your Contribution

My contribution to Tenali focuses on frontend modularization, particularly extracting independent mathematical application components from the large `App.jsx` file.

I started contributing in October 2026.

### Merged contributions

| Pull request | Contribution | Merge commit |
|---|---|---|
| [#487](https://github.com/vicharanashala/tenali/pull/487) | Extract TatsavitApp into a separate component | `d1762b88` |
| [#490](https://github.com/vicharanashala/tenali/pull/490) | Extract CustomApp into a separate component | `c73e2c27` |
| [#499](https://github.com/vicharanashala/tenali/pull/499) | Extract IntervalSchedulingApp into a separate component | `bc385e00` |

These contributions have been merged into the upstream repository.

### Additional submitted contributions

I have also submitted further component extraction pull requests, including:

| Pull request | Components |
|---|---|
| [#500](https://github.com/vicharanashala/tenali/pull/500) | ExtendedEuclidApp |
| [#526](https://github.com/vicharanashala/tenali/pull/526) | ScaffoldedTablesApp and LakshyaTablesApp |
| [#528](https://github.com/vicharanashala/tenali/pull/528) | YazdanTablesApp and JatinTablesApp |
| [#529](https://github.com/vicharanashala/tenali/pull/529) | SuperTables1App and SuperTablesApp |
| [#530](https://github.com/vicharanashala/tenali/pull/530) | RandomMixApp and FuncEvalApp |

These are submitted contributions and are not being claimed as merged at the time of this document.

### Development approach

My component extraction work aims to:

- Preserve existing mathematical functionality.

- Maintain the existing user interface and navigation.

- Identify and preserve shared component dependencies.

- Move independent components into dedicated files.

- Keep pull requests focused on their intended scope.

- Verify changes using ESLint, production builds and manual functional testing.

- Address review feedback and merge conflicts.

### Practical validation example: PR #500

The ExtendedEuclidApp extraction was tested with normal, large and negative integer inputs.

Following the maintainer's instructions, the branch was rebased onto upstream `main`, preserving both existing and newly introduced component imports.

The frontend production build passed. After obsolete suppressions were pruned, ESLint completed with exit code zero, zero errors and 123 warnings.

The API contract, BKT unit tests, client tests and client lint CI checks passed. The client and server dependency audit checks failed due to reported dependency vulnerabilities.

No unrelated dependency upgrades were introduced.

### Future contribution plan

My immediate plan is to continue the remaining component extraction work associated with issue #239 according to the maintainer-approved merge sequence.

I will update each pull request when instructed by the maintainers, resolve merge conflicts carefully and perform regression testing to verify that existing functionality is preserved.

The guest XP issue and other improvement ideas identified in this document can be considered for separate contributions after discussion with the maintainers.

My goal is to contribute to a more modular, maintainable and reliable frontend while preserving Tenali's existing educational functionality.

---

**Repository reference:** [vicharanashala/tenali](https://github.com/vicharanashala/tenali)

**Primary contribution issue:** [#239 — Extract the remaining custom components](https://github.com/vicharanashala/tenali/issues/239)

**Reviewed source revision:** `bc385e00`
