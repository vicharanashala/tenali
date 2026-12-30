

# Contributor Onboarding — Kratika Varshney

- **Contributor:** Kratika Varshney (`@Kratikavarshney-16`)
- **Co-Contributor:** Tanishka Sharma (`@Tanishkaasharmaa`)
- **Target Repository:** `vicharanashala/tenali`
- **Primary Feature Contribution:** Read Tenali's Mind (PR [#595](https://github.com/vicharanashala/tenali/pull/595), follow-up to #101 / #371)

---

## 1. What is Tenali?

Tenali is an open-source adaptive mathematics learning platform built around interactive puzzles, conceptual learning, multiplayer challenges, and step-by-step explanations. Named after Tenali Raman, a figure remembered for wit and logical reasoning, the platform aims to make mathematics more engaging by moving learners beyond static worksheets and rote memorization.

Tenali primarily serves learners looking for engaging, self-paced mathematics practice. It aims to make mathematics more interactive through adaptive questions, visual concept labs, multiplayer challenges, and supplementary learning activities.

Rather than relying entirely on fixed question sets, Tenali adapts question difficulty according to each learner's answers. It also provides step-by-step explanations when learners get stuck, visual learning experiences covering topics from arithmetic to linear algebra and calculus, and game-like elements such as live 1-vs-1 duels, badges, and streaks.

---

## 2. What Do I Understand by Tenali (as a System)?

As a full-stack system, Tenali connects students, educators, administrators, and open-source contributors through a web-based learning platform.

Students can access learning activities as guests or through authenticated accounts. Educators and administrators can work with learning progress and optional proctoring features, while contributors maintain and extend the platform.

The core architecture consists of a Node.js and Express backend (`server/index.js`) and a React 19 + Vite 8 frontend (`client/`).

The major components and their interactions are as follows:

- **Home and Discovery Layer:** The frontend uses tile metadata from `client/src/features/tiles.js` (`TILES` and `FEATURED_TILES`) to display available activities and direct learners to quizzes, concept labs, games, and multiplayer modes.

- **Question → Check → Explain Flow:** A typical puzzle interaction starts when the frontend requests a question through `GET /<type>-api/question`. The learner submits an answer through `POST /<type>-api/check`. If a step-by-step explanation is required, the request can include `{ solve: true }` in the POST body.

- **Adaptive Difficulty and Progress:** The system adjusts quiz difficulty according to the learner's recent performance. This allows learners to progress through questions suited to their current understanding.

- **Database and Persistence:** MongoDB, accessed through Mongoose, supports application data persistence. MongoDB is optional for local development; when it is unavailable, certain functionality can use in-memory storage. However, data maintained in memory is not preserved between server restarts.

- **Authentication and Sessions:** JWT-based authentication and password hashing support user accounts and protected application functionality. Session and user-state management connect individual interactions with the wider learning experience.

- **Real-Time and Auxiliary Features:** Socket.IO supports multiplayer experiences such as the Battle Arena. The platform also includes a Code Playground, optional proctoring functionality, and interactive deduction games such as Read Tenali's Mind.

- **Deployment:** The repository documentation describes `main` as deploying to `tenali.fun/summership/`. The bare root domain is served separately through the `tenali-root` branch, which maintainers update from tested releases.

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
| Tests | `server/__tests__/`, `server/routes/__tests__/`, `server/hints/__tests__/`, `server/lib/__tests__/`, `server/tests/`, and frontend test files | Automated testing |

The repository has an established full-stack structure, with different learning activities integrated into a common application. Its existing infrastructure provides a foundation for adding new features and improving the maintainability of the platform.


## 4. Gaps Observed in the Code

While reviewing the Tenali repository, I identified several areas where the existing architecture and implementation could be improved. These observations cover the overall platform, including its frontend, backend, database handling, application navigation, and reliability.

### 4.1 Frontend Architecture and Component Complexity

**Where:** `client/src/App.jsx` and related frontend modules.

**What:** The main frontend application contains a substantial amount of application-level logic and feature integration. Although the repository has started separating functionality into modules under `client/src/apps/`, some responsibilities remain concentrated in the main application component.

**Why it matters:** As Tenali continues to grow and introduce more learning activities, maintaining a large central component can make debugging, testing, and integrating new features more difficult. Better separation of responsibilities would improve maintainability and make individual features easier to work on.

### 4.2 Backend Architecture and Route Organization

**Where:** `server/index.js` and `server/routes/`

**What:** The backend already has modular route files for different application features. However, the main server file still handles several responsibilities, including server configuration, application integration, and endpoints that could be organized into more focused modules.

**Why it matters:** Keeping too much application logic in the main server file can make the backend harder to navigate and maintain. Separating routes, business logic, and supporting services would improve code organization and make individual features easier to test.

### 4.3 Database Reliability and Persistence

**Where:** Backend database connection and fallback logic.

**What:** MongoDB is optional in the local development setup, and certain functionality can use in-memory storage when the database is unavailable. However, data maintained in memory is not preserved after a server restart.

**Why it matters:** This behaviour is useful during local development, but it can create limitations when functionality depends on persistent data. Developers also need clear visibility into whether the application is using database-backed storage or an in-memory fallback.

### 4.4 Application Navigation and State Management

**Where:** `client/src/App.jsx`, `client/src/lib/router.js`, and related frontend modules.

**What:** Tenali uses a mix of full-page navigation, React state, custom events, and browser History API methods instead of a consistent routing approach. Additionally, `handlePopState` does not restore all state required by Learning Journey and Transfer views. The main `App()` component also remains over 3,300 lines long, with significant application-level state and navigation logic.

**Why it matters:** These inconsistencies can make browser Back/Forward behaviour unpredictable and increase complexity when maintaining or integrating new features.

### 4.5 Error Handling and Observability

**Where:** `server/lib/logger.js`, `server/index.js`, `server/routes/`, and `client/src/`.

**What:** Tenali already has backend logging, global Express error middleware, and a health-check endpoint. However, error handling remains inconsistent: some backend errors bypass the central logger or expose raw error messages, while empty frontend `catch` blocks can silently discard failures. The application also lacks external production monitoring and log rotation.

**Why it matters:** Consistent error handling and better monitoring would make failures easier to identify, simplify debugging, and improve reliability in production.

---

## 5. Ideas for the Project

The following ideas are proposed improvements based on the repository-wide gaps identified above. They are possible future enhancements, not claims that these changes have already been implemented.

### 5.1 Gradual Frontend Modularization

**What:** Gradually separate the main frontend application into smaller, focused components and modules.

**Why:** Improve maintainability and make individual learning activities easier to develop, test, and debug.

**How:** Identify independent responsibilities in `App.jsx`, extract reusable components and shared logic, and introduce clear boundaries between application-level navigation and individual feature implementations.

### 5.2 Improved Backend Modularization

**What:** Continue separating backend responsibilities into dedicated route and service modules.

**Why:** Reduce the complexity of the main server file and make the backend easier to maintain as the platform grows.

**How:** Move feature-specific endpoints into dedicated routers under `server/routes/` and separate business logic into service modules where appropriate. Keep server initialization and configuration separate from feature-level implementation.

### 5.3 Improved Database Reliability

**What:** Improve database fallback handling and make persistence limitations more visible.

**Why:** Help developers identify database connectivity problems and reduce unexpected data loss.

**How:** Introduce structured database-fallback warnings, consistent error handling, and clear separation between temporary in-memory data and persistent database-backed data. Evaluate persistent storage for functionality that requires data to survive restarts.

### 5.4 Consistent Navigation and State Management

**What:** Establish more consistent navigation and state-management practices across the platform.

**Why:** Provide predictable behaviour when users move between different learning activities and application screens.

**How:** Review browser-history handling, identify shared navigation responsibilities, and separate complex feature-specific state from application-level state. Introduce reusable approaches for common navigation and state transitions.

### 5.5 Better Error Handling and Monitoring

**What:** Improve consistency in application-level error handling and extend production observability using the existing logging infrastructure.

**Why:** Make it easier to identify failures and improve the user experience when APIs, databases, or other services become unavailable.

**How:** Standardize API error responses, ensure backend errors consistently use the existing logger, provide appropriate frontend fallback states, and evaluate log rotation, remote log shipping, and external monitoring for production environments.
## 6. My Contribution

I am contributing to the collaborative development of **Read Tenali's Mind** alongside Tanishka Sharma.

We are working on the same feature and share the overall objective of improving its functionality, reliability, and user experience. Our work covers interconnected parts of the implementation rather than two separate versions.

### 6.1 Mind Reader Inference Engine Improvements

**Relevant files:**
- `server/mindReaderEngine.js`
- `server/mindReaderKB.js`

My contributions include:

- Extracting and improving the Mind Reader inference engine.
- Implementing hybrid question scoring using Information Gain (IG) and Expected Remaining Candidates (ERC).
- Improving candidate probability updates and tie-breaking when candidates have similar probabilities.
- Improving confidence calculations based on answer consistency and contradictions.
- Adding prediction conditions to avoid premature guesses.
- Handling similar concepts and missed-question scenarios.

The initial knowledge-base work was started by Tanishka, and I built upon that work while improving the inference and question-selection logic.

### 6.2 You Guess Challenge Mode Backend

**Relevant files from the earlier implementation:**

- `server/challengeConfig.js`
- `server/challengeService.js`
- `server/mindReaderEvents.js`
- `server/index.js`

I initially worked on the backend implementation of the You Guess challenge mode, including its configuration, service logic, and event-handling structure through separate challenge modules.

During the review and integration process, these three modules were identified as unused by the running application and were removed from PR #595. The current You Guess implementation uses routes integrated directly into server/index.js.

### 6.3 Concept Tracking and Level Progression

**Relevant files:**
- `server/index.js`
- `client/src/MindReaderApp2.jsx` — PR #595

My contributions included changes to concept tracking and level progression.

- Added server-side tracking to help avoid immediately repeating the last concept selected within a level.
- Improved the concept-selection fallback logic.
- Initially worked on passing previous concept information during level starts and retries.

During subsequent review, the client-side concept ID forwarding was disabled to avoid exposing answer-related information. The current non-repetition behaviour relies on server-side tracking rather than exposing the concept ID to the client.

### 6.4 Knowledge-Base and Curriculum Improvements

**Relevant files:**
- `server/data/concepts.json`
- `server/data/levels.json`
- `server/data/worlds.json`
- `server/mindReaderKB.js`

I contributed to the collaborative development and expansion of the Mind Reader curriculum.

My work included:

- Updating concept data and associated educational information.
- Improving clues and hints for concepts.
- Contributing to level and world progression data.
- Supporting consistency between concepts, levels, and their associated curriculum structure.

These files were developed collaboratively. Tanishka created the initial curriculum structure and also made substantial subsequent expansions.

### 6.5 Level-Selection and Feature Integration

**Relevant file:**
- `client/src/MindReaderApp2.jsx` — PR #595

I contributed to the early level-selection integration logic and related state updates within the Mind Reader frontend.

This included work on connecting level-selection information with the gameplay flow and supporting the progression-related interface. The level map and its later UI refinements were developed further through Tanishka's subsequent work.

### 6.6 Testing and Review Improvements

**Relevant file:**

- `server/__tests__/mindReaderEngine.test.js`
- `server/__tests__/mindreader.test.js`
- `server/index.js`

As part of the review and integration work for PR #595, I:

- Added 24 automated tests for the Mind Reader inference engine, covering entropy, likelihood calculations, information gain, candidate selection, confidence thresholds, and inference convergence.
- Extended the Mind Reader route test suite with 5 additional route and authentication tests while retaining the existing tests.
- Added explicit Vitest imports to ensure the test files execute correctly when running Vitest from the repository root.
- Added .unref() to the session-pruning timers so they do not unnecessarily keep the Node.js process alive.
- Reviewed the backend implementation and removed unused challenge modules from PR #595.

Testing results:

- Mind Reader inference engine: 24 tests passed.
- Mind Reader route and authentication suite: 13 tests passed.
- Total: 37 targeted tests passed across both test suites.

These testing and review improvements have been incorporated into PR #595.

### Co-Contributor Credit — Tanishka Sharma (`@Tanishkaasharmaa`)

Tanishka has made major contributions to the Read Tenali's Mind feature, including:

- Built the core Mind Reader and Reverse Mind Reader gameplay experiences, including animations, Risk Meter, results screens, and backend APIs.
- Developed the Guess Mind frontend, level map, clue progression, XP system, and interactive avatar components.
- Created and expanded the curriculum to **84 levels across 7 kingdoms**.
- Added educational hints for 152 concepts, with the curriculum subsequently expanded to 420 total concepts.
- Created reusable UI components, integrated illustrated avatars, and implemented sound effects using the Web Audio API.
- Improved authentication, backend integration, and code modularity during PR review.



---



