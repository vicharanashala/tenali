

# Contributor Onboarding — Kratika Varshney

- **Contributor:** Kratika Varshney (`@Kratikavarshney-16`)
- **Co-Contributor:** Tanishka Sharma (`@Tanishkaasharmaa`)
- **Target Repository:** `vicharanashala/tenali` (`main` branch)
- **Collaborative Feature:** Read Tenali's Mind (`#595`, follow-up to `#101` / `#371`)

---

## 1. What is Tenali?

Tenali is an open-source adaptive mathematics learning platform built around interactive puzzles, conceptual learning, multiplayer challenges, and step-by-step explanations. It aims to make mathematics more engaging by moving learners beyond static worksheets and repetitive practice.

It primarily serves students looking for engaging, self-paced mathematics practice, educators interested in structured curriculum coverage, and student developers contributing to an open-source educational platform.

Rather than relying entirely on fixed question sets, Tenali generates many mathematics questions dynamically and adjusts difficulty according to the learner's performance. It also provides supplementary activities and interactive learning experiences.

---

## 2. What Do I Understand by Tenali (as a System)?

As a full-stack system, Tenali connects students, educators, administrators, and open-source contributors through a web-based learning platform.

Students can access learning activities as guests or through authenticated accounts. Educators and administrators can work with learning progress and optional proctoring features, while contributors maintain and extend the platform.

The core architecture consists of a Node.js/Express backend (`server/index.js`) and a React 19 + Vite 8 frontend (`client/`).

The major components and their interactions are as follows:

- **Home and Discovery Layer:** The frontend uses tile metadata from `client/src/features/tiles.js` (`TILES` and `FEATURED_TILES`) to display available activities and direct learners to quizzes, concept labs, games, and multiplayer modes.

- **Question → Check → Explain Flow:** A typical puzzle interaction starts when the frontend requests a question through `GET /<type>-api/question`. The learner submits an answer through `POST /<type>-api/check`. If a step-by-step explanation is required, the request can include `{ solve: true }` in the POST body.

- **Adaptive Difficulty and Progress:** The system adjusts quiz difficulty according to the learner's recent performance. This allows learners to progress through questions suited to their current understanding.

- **Database and Persistence:** MongoDB, accessed through Mongoose models, stores information such as user accounts, progress, statistics, and other application data. The system also supports in-memory fallback behaviour in certain situations where MongoDB is unavailable.

- **Authentication and Sessions:** JWT-based authentication and password hashing support user accounts and protected application functionality. Session and user-state management connect individual interactions with the wider learning experience.

- **Real-Time and Auxiliary Features:** Socket.IO supports multiplayer experiences such as the Battle Arena. The platform also includes a Code Playground and optional proctoring functionality.

- **Deployment:** Contributor changes are integrated into the `main` branch, which deploys to `tenali.fun/summership/`. The bare root domain is served separately through the `tenali-root` branch.

Overall, Tenali works as an interconnected system: the frontend manages user interactions, the backend processes requests and application logic, the database maintains relevant information, and supporting services provide authentication, real-time communication, and other learning capabilities.

---

## 3. Current State of the Repository — What Has Been Done So Far

The repository already contains a broad range of educational features and supporting infrastructure.

### Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React 19, Vite 8 |
| Backend | Node.js, Express 5 |
| Database | MongoDB, Mongoose |
| Authentication | JWT, bcryptjs |
| Real-time communication | Socket.IO |
| Testing | Vitest, React Testing Library, Supertest |

### Implemented Features

- **Mathematics Puzzle System:** A wide range of puzzle types covering different mathematical topics and difficulty levels.
- **Adaptive Difficulty:** Question difficulty adjusts according to the learner's performance.
- **Progress Tracking:** User progress, streaks, topic milestones, and statistics can be maintained.
- **Step-by-Step Explanations:** Learners can request explanations to understand how a solution is reached.
- **Battle Arena:** A real-time multiplayer experience supported by Socket.IO.
- **Code Playground:** An interactive environment for working with code.
- **Authentication and User Management:** User accounts and protected functionality supported by JWT and password hashing.
- **Proctoring:** Optional webcam and focus-event monitoring functionality.
- **Additional Learning Activities:** Supplementary interactive modules and games.

### Repository Organization

| Area | Important files/directories | Purpose |
|---|---|---|
| Main frontend | `client/src/App.jsx` | Main application entry point |
| Feature registry | `client/src/features/tiles.js` | Feature and home-screen tile configuration |
| Backend | `server/index.js` | Express server and API integration |
| Backend routes | `server/routes/` | Modular route handling |
| Database | MongoDB and Mongoose models | Application data persistence |
| Tests | `server/test/` and frontend test files | Automated testing |

The repository has an established full-stack structure, with different learning activities integrated into a common application. Its existing infrastructure provides a foundation for adding new features and improving the maintainability of the platform.

---

## 4. Gaps Observed in the Code

The following are potential improvement areas identified from the available repository snapshots. They should be checked against the latest `main` branch before being treated as confirmed current issues.

### 4.1 In-memory session management

**Where:** `server/index.js`

**What:** Some application session information is maintained using in-memory JavaScript Maps, including `guessMindSessions` and `reverseSessions`.

**Why it matters:** Session information can be lost when the server restarts and may not be shared across multiple server instances. Persistent session management would improve reliability and support future scaling.

### 4.2 Limited frontend test coverage

**Where:**
- `client/src/MindReaderApp2.jsx`
- `client/src/MindReaderApp.jsx`
- `client/src/ScratchCardModal.jsx`

**What:** The available implementation includes backend tests, but there appear to be opportunities to expand automated frontend interaction testing.

**Why it matters:** Tests for user interactions, loading states, navigation, and error handling would help prevent regressions when the application is updated.

### 4.3 Knowledge-base consistency

**Where:**
- `server/data/concepts.json`
- `server/data/levels.json`
- `server/data/worlds.json`
- `server/mindReaderKB.js`

**What:** The knowledge base depends on consistently structured concepts, clues, and hints. Missing or inconsistent data can affect the behaviour of the functionality that uses it.

**Why it matters:** Data consistency is important for correctness and for maintaining a reliable learning experience.

### 4.4 Frontend component complexity

**Where:**
- `client/src/App.jsx`
- `client/src/MindReaderApp2.jsx`

**What:** Some frontend responsibilities are concentrated in large components.

**Why it matters:** This can make debugging, testing, and future feature development more difficult. Separating reusable UI elements and independent logic would improve maintainability.

### 4.5 Backend route organization

**Where:** `server/index.js`

**What:** Some API integration is handled within the main server file rather than being fully separated into dedicated route modules.

**Why it matters:** Moving related endpoints into dedicated routers would improve code organization, simplify testing, and make future changes easier.

---

## 5. Ideas for the Project

### 5.1 Persistent session management

**What:** Introduce persistent session storage instead of relying entirely on in-memory Maps.

**Why:** Prevent session loss after server restarts and support multiple backend instances.

**How:** Evaluate MongoDB-backed session storage and introduce suitable expiry and cleanup rules.

### 5.2 Automated knowledge-base validation

**What:** Introduce schema validation for structured knowledge-base data.

**Why:** Prevent missing fields, duplicate identifiers, and inconsistent references from affecting application functionality.

**How:** Define schemas and run validation during testing or builds.

### 5.3 Improved automated testing

**What:** Expand automated frontend and integration tests.

**Why:** Protect important user flows from regressions and improve confidence when introducing new functionality.

**How:** Add component and integration tests for user interactions, navigation, loading states, error handling, and API responses.

### 5.4 Better debugging and evaluation

**What:** Improve the availability of structured diagnostic information for complex application logic.

**Why:** Developers should be able to understand why a particular result or behaviour occurred.

**How:** Introduce structured logs and evaluation metrics where appropriate, while keeping development diagnostics separate from user-facing output.

### 5.5 Modular application architecture

**What:** Gradually separate frontend and backend responsibilities into smaller modules.

**Why:** Improve maintainability as the platform grows.

**How:** Identify reusable components, move independent logic into dedicated modules, and introduce focused API route files.

### 5.6 Improved application reliability

**What:** Strengthen error handling and state management across the platform.

**Why:** Unexpected API responses, network failures, or server interruptions should not unnecessarily disrupt the learner's experience.

**How:** Introduce consistent API error responses, appropriate frontend fallback states, and improved session handling.

---

## 6. My Contribution

I am contributing to the collaborative development of the **Read Tenali's Mind** feature alongside Tanishka Sharma.

We are working on the same feature and share the overall objective of improving its functionality, reliability, and user experience. Our work covers interconnected parts of the implementation rather than two separate versions.

### Contributions made by me

**1. Mind Reader inference engine improvements**

Relevant files:
- `server/mindReaderEngine.js`
- `server/mindReaderKB.js`
- `server/test_mindreader.js`

My contributions include:

- Improving probability-based candidate updates.
- Implementing hybrid question scoring using Information Gain and Expected Remaining Candidates.
- Improving tie-breaking for candidates with similar probabilities.
- Improving confidence calculations based on answer consistency and contradictions.
- Adding prediction conditions to avoid premature guesses.
- Handling similar concepts and missed-question scenarios.

**2. You Guess challenge mode**

Relevant files:
- `server/challengeConfig.js`
- `server/challengeService.js`
- `server/mindReaderEvents.js`
- `server/test_challenge.js`

My contributions include the backend functionality for the You Guess challenge mode, its configuration, service logic, event handling, and associated tests.

**3. Concept tracking and level progression**

Relevant file:
- `client/src/MindReaderApp2.jsx`

My contributions include changes to concept tracking and level progression, including passing previous concept information when starting or retrying levels to help avoid immediate repetition.

**4. Knowledge-base and curriculum improvements**

Relevant files:
- `server/data/concepts.json`
- `server/data/levels.json`
- `server/data/worlds.json`

I contributed updates to concept and curriculum data, including clues, hints, and progression-related information.

**5. Level-selection and feature integration**

Relevant file:
- `client/src/MindReaderApp2.jsx`

I also contributed to the initial level-selection interface and related feature integration.

**Co-Contributor Credit — Tanishka Sharma (@Tanishkaasharmaa)**

Built the core Mind Reader and Reverse Mind Reader gameplay experiences, including animations, Risk Meter, results screens, and backend APIs.

Developed the Guess Mind frontend, level map, clue progression, XP system, and interactive avatar components (MindReaderApp2.jsx, MindReader2.css).

Expanded the curriculum to 84 levels across 7 kingdoms and added educational hints for 152 concepts.

Created reusable UI components, integrated illustrated avatars, and implemented sound effects using the Web Audio API.

Improved authentication, backend integration, and code modularity during PR review.
