# Contributor Onboarding Document — Tenali

**Contributor Names:** R. Yeshwanth, Meghana S
**GitHub Usernames:** yeshu-007, meghanasp309
**Team Status:** Both contributors are working as one team.
**PR Submitted By:** yeshu-007
**File Name:** ONBOARDING-Yeshwanth-Meghana.md 
**GitHub Usernames:** [yeshu-007](https://github.com/yeshu-007), [meghanasp309](https://github.com/meghanasp309)  
**Original Date:** September 1, 2026  
**Revision Date:** December 16, 2026  
**Target Directory:** `Ideas/`  

---

## 1. What is Tenali?

Tenali is an adaptive mathematics learning and interactive STEM practice platform designed for K–12 students, ranging from foundational arithmetic through Cambridge IGCSE and high school mathematics.

Named after the Indian scholar Tenali Raman, who was known for his logical thinking and problem-solving abilities, the platform aims to transform mathematical learning into an engaging, interactive and personalised practice experience.

### The Problem It Solves

Traditional mathematics education relies heavily on static textbooks, printed worksheets and fixed question databases. This approach has several limitations:

1. **Rote Memorization & Question Exhaustion:** Fixed question sets allow students to memorize numerical answers instead of understanding the underlying mathematical procedures.

2. **Difficulty Misalignment:** Standard problem sets treat learners uniformly. Advanced students may lose interest due to insufficient challenge, while struggling students may become frustrated by difficult problems.

3. **Delayed Feedback:** Traditional homework may receive feedback hours or days later, allowing misconceptions to persist before corrections are provided.

Tenali addresses these challenges through **on-the-fly algorithmic question generation**. Many mathematical problems are generated dynamically using mathematical rules and parameter constraints, while modules such as general knowledge and vocabulary use curated question banks.

Adaptive difficulty, immediate feedback, step-by-step explanations, multiplayer activities and daily warmup exercises contribute to a more interactive and personalised learning environment.

---

## 2. What do you understand by Tenali (as a system)?

Tenali is an educational technology system built using a React frontend, a Node.js/Express backend and MongoDB-based persistence. It combines mathematical question generation, adaptive learning, progress tracking and interactive educational activities.

### System Architecture Overview

```
+-------------------------------------------------------+
|                 CLIENT LAYER (React + Vite)           |
|                                                       |
|  Dashboard    Quiz Apps    Battle Arena   Daily Warmup |
+---------------------------+---------------------------+
                            |
                    HTTP REST / WebSocket
                            |
                            v
+-------------------------------------------------------+
|              SERVER LAYER (Node.js + Express)          |
|                                                       |
|  Authentication     Rate Limiting     Socket.IO       |
|                                                       |
|  Algorithmic Question Generation                     |
|  Answer Verification and Explanation Generation      |
|  LIL Attempt Processing and Concept Mastery          |
|  Progress Tracking                                   |
+---------------------------+---------------------------+
                            |
                         Mongoose
                            |
                            v
+-------------------------------------------------------+
|                  DATA LAYER (MongoDB)                 |
|                                                       |
|       Users - Progress - Attempts - Learning Events   |
+-------------------------------------------------------+
```

### Key Roles & Personas

- **Student / Learner:** Solves adaptive quizzes, studies mathematical concepts, participates in multiplayer activities and completes daily warmup exercises.

- **Maintainer / Administrator:** Maintains educational content, application functionality, authentication and supporting infrastructure.

- **Parent / Family (Proposed Extension):** Could participate in screen-free mathematical activities through a future Family Practice module. This module is currently a proposal rather than an implemented feature.

### Main System Entities & Subsystems

1. **Algorithmic Puzzle Endpoints**

   Express endpoints generate mathematical questions and validate student answers. Many modules follow a question-and-check API structure:

   - `GET /<type>-api/question`
   - `POST /<type>-api/check`

2. **Adaptive Difficulty Engine**

   Practice modules adjust question difficulty based on learner performance. Difficulty levels can include easy, medium, hard and extra-hard categories, depending on the module.

3. **Step-by-Step Explanation Engine**

   The backend provides mathematical explanations through functions such as `generateExplanation()`, helping students understand the procedures required to solve supported problems.

4. **LIL (Learner Intelligence Layer)**

   The LIL infrastructure supports attempt tracking, concept mastery and learning events.

   The `processAttempt()` function is already connected to the application through:

   - [server/index.js](../server/index.js)
   - [server/conceptSession.js](../server/conceptSession.js)

5. **Daily Warmup and Review**

   The application includes daily warmup interfaces through:

   - [DailyWarmupCard.jsx](../client/src/components/DailyWarmupCard.jsx)
   - [WarmupModal.jsx](../client/src/components/WarmupModal.jsx)

   These components provide opportunities for reinforcement and continued practice.

6. **Live Battle Arena**

   Socket.IO supports real-time multiplayer interactions, allowing students to participate in competitive learning activities.

7. **Code Execution Sandbox**

   The local code runner associated with `/api/playground2` defines nine programming languages:

   - C
   - C++
   - Python
   - JavaScript
   - Java
   - PHP
   - Go
   - Rust
   - R

   These language configurations are defined in [server/compiler.js](../server/compiler.js). Actual code execution requires appropriate sandbox isolation and the necessary language runtimes.

8. **Proctoring and Supervision**

   Client-side proctoring functionality supports supervision and monitoring during relevant learning activities.

### High-Level Data Flow — Example: Solving a Math Problem

Consider a student attempting the question `42 + 37`.

1. **Question Request:** The frontend requests a generated mathematical question from the corresponding backend API.

2. **Question Generation:** The backend generates the operands and returns the question to the frontend.

3. **Answer Submission:** The student enters an answer, such as `75`, and submits it for verification.

4. **Answer Verification:** The backend compares the submitted answer with the correct answer, `79`, and returns the result.

5. **Attempt Processing:** Where applicable, the connected LIL pipeline processes attempt information to support progress tracking and concept mastery.

6. **Feedback:** The frontend displays the result and provides explanation or progression options supported by the respective practice module.

The dedicated Leitner flashcard engine and automatic ingestion of incorrect answers into a Relearn Deck are proposed extensions. They are not part of this existing data flow.

---

## 3. Current State of the Repository — What Has Been Done So Far

### Technical Infrastructure & Stack

| Component | Technology / Functionality |
|---|---|
| Frontend | React, Vite, JavaScript and CSS |
| Backend | Node.js and Express |
| Database | MongoDB and Mongoose |
| Authentication | JWT-based authentication and bcrypt password hashing |
| Real-Time Communication | Socket.IO |
| Mathematical Rendering | KaTeX |
| Mathematical Visualization | Three.js and Mafs |
| Animations | Framer Motion |
| Proctoring | face-api.js |
| Security | Rate limiting and CORS origin restrictions |
| Deployment | Nginx, systemd and Render configuration |

The backend includes database-dependent functionality. Some application services can continue operating without MongoDB, but this does not guarantee that all authentication and persistence features remain available.

### Implemented Feature Inventory

- **Algorithmic Mathematics and Logic Puzzles:** Practice modules covering arithmetic, algebra, geometry, trigonometry, calculus, statistics, probability and logic.

- **Adaptive Difficulty Engine:** Adjusts practice difficulty based on learner performance.

- **Step-by-Step Explanation Engine:** Provides mathematical solution guidance for supported questions.

- **Live Battle Arena:** Real-time multiplayer learning activities using Socket.IO.

- **Detective Agency and Math Mysteries:** Story-based mathematical problem-solving activities.

- **Daily Warmup:** Existing warmup and review components for continued learning.

- **LIL Mastery and Attempt Analytics Pipeline:** Already connected through `processAttempt()` calls in `server/index.js` and `server/conceptSession.js`.

- **Proctoring and Supervision:** Client-side supervision functionality.

- **Code Sandbox:** The application includes Judge0-related functionality through `/api/playground` and a local compiler configuration through `/api/playground2`. The local compiler defines nine languages, with execution subject to sandbox isolation requirements.

- **Vocabulary Trainer and General Knowledge Quiz Bank:** The repository README reports 7,662 vocabulary words and 991 general knowledge questions.

- **Cambridge IGCSE Curriculum:** Guided mathematical learning through a 24-chapter curriculum. Chapter components such as `Chapter1App` through `Chapter5App` are implemented components, not empty stubs.

### Proposed Features Not Currently Implemented

The following ideas are not implemented as dedicated modules in the inspected upstream repository:

1. **Relearn Flashcard Practice Engine**

   The dedicated files `server/flashcards.js` and `client/src/flashcards/` described in the earlier document are not present in upstream main.

2. **Automatic Relearn Deck Integration**

   Automatically converting selected incorrect quiz answers into personalised spaced-repetition flashcards is a proposed extension.

3. **Family Practice (Home Activities)**

   The proposed `server/homeActivities.js` and `client/src/homeActivities/HomeActivitiesApp.jsx` files are not existing modules in upstream main.

These features are discussed as future proposals in Sections 5 and 6.

---

## 4. Gaps Observed in the Code

The following findings are based on source-code inspection of upstream main on December 16, 2026.

These findings identify potential improvements. They do not represent completed fixes or successful end-to-end testing.

Line numbers correspond to the inspected repository revision and may change as upstream development continues.

### Gap 1: Usability Bug — Disabled Solve Button on Empty Answer Inputs

**File Location:**

[client/src/App.jsx](../client/src/App.jsx)

**Relevant Lines:** 1766, 5007 and 62049.

**What Is Wrong:**

Several Solve buttons are disabled when the corresponding answer input is empty.

Although the exact disabling conditions differ between components, the common behaviour is that students cannot access the solution until an answer has been entered.

**Why It Matters:**

Students who are unable to begin solving a mathematical problem may need to enter an arbitrary answer before accessing the explanation.

This introduces unnecessary friction and reduces the usefulness of the Solve feature as a learning aid.

**Proposed Solution:**

Allow students to access the Solve functionality when a valid question is available, without requiring a non-empty answer.

Necessary loading conditions and other safeguards should remain in place to prevent duplicate or invalid requests.

**Expected Benefit:**

- Improved accessibility for struggling learners.
- Reduced unnecessary interaction.
- More effective use of mathematical explanations.

### Gap 2: Authentication Bug — Inconsistent JWT LocalStorage Key

**File Locations:**

- [client/src/components/DailyWarmupCard.jsx](../client/src/components/DailyWarmupCard.jsx) — Line 21.
- [client/src/components/WarmupModal.jsx](../client/src/components/WarmupModal.jsx) — Line 155.
- [client/src/App.jsx](../client/src/App.jsx) — Reference for the established authentication key.

**What Is Wrong:**

The established authentication token key used by the application is:

```javascript
localStorage.getItem('tenali-auth-token')
```

However, the two warmup components read:

```javascript
localStorage.getItem('tenali-token')
```

Repository code inspection did not identify an application write to the `tenali-token` key.

**Why It Matters:**

A student authenticated through the normal login mechanism may have a valid token stored under `tenali-auth-token`, while the warmup components attempt to retrieve it using a different key.

Consequently, the warmup requests may omit the Authorization header and be treated as unauthenticated or guest requests.

The affected components conditionally include the authorization header, so the issue should not be described as necessarily sending `Bearer null`.

**Proposed Solution:**

Use the established authentication token helper or the consistent `tenali-auth-token` key across the affected warmup components.

Test both authenticated and unauthenticated request behaviour before submitting the implementation.

**Expected Benefit:**

- Consistent authentication behaviour.
- Reliable identification of authenticated learners.
- Improved consistency across application modules.

---

## 5. Ideas for the Project

The following ideas are proposed contributions. They are not implemented features in this onboarding pull request and would require maintainer approval and separate implementation work.

### Idea 1: Relearn — Flashcard Practice Engine [Medium Effort]

**What:**

Develop an interactive flashcard system that generates review cards from existing educational content and selected incorrect answers.

The system would use a Leitner-style spaced-repetition mechanism associated with the student's account.

**Why It Is Feasible:**

Tenali already contains educational content, mathematical questions and learner progress information that could support a dedicated flashcard system.

The proposed feature could complement existing review functionality without requiring an entirely new curriculum.

Potential overlap with existing review mechanisms should be evaluated before implementation.

**Proposed Implementation:**

- Extract definitions and suitable question-answer pairs from existing curriculum content.
- Introduce a dedicated flashcard persistence model, such as `FlashcardProgress`.
- Implement a five-box Leitner review cycle with proposed intervals of 1, 3, 7, 14 and 30 days.
- Create an interactive flashcard review interface.
- Display due-card counts and review progress.
- Explore integration with selected incorrect quiz answers.

**Expected Outcome:**

A personalised revision system that helps students reinforce mathematical concepts and revisit difficult questions.

### Idea 2: Error Pattern Analysis [Medium Effort]

**What:**

Extend the existing learner analytics functionality to identify recurring mathematical mistakes and provide more relevant follow-up practice.

Potential patterns include:

- Repeated incorrect answers.
- Possible careless mistakes.
- Recurring difficulties with particular concepts.
- Common procedural errors.

**Why It Is Feasible:**

Tenali already contains an implemented and connected LIL attempt-processing pipeline.

Rather than wiring a dormant system, this proposal would extend existing functionality to support additional mistake analysis and personalised recommendations.

**Proposed Implementation:**

- Study the existing `processAttempt()` pipeline and available attempt information.
- Analyse repeated incorrect answers and relevant timing information.
- Develop and validate error classification rules.
- Avoid relying solely on response time to determine whether a learner has a conceptual misunderstanding.
- Explore integration with the proposed Relearn Flashcard Practice Engine.

**Expected Outcome:**

More targeted practice recommendations based on recurring learner difficulties and observed mistake patterns.

### Idea 3: Family Practice — Screen-Free Home Activities [Medium Effort]

**What:**

Develop a parent-child engagement module offering weekly hands-on mathematical activities that can be completed outside the application.

Example activities include:

- Understanding ratios through cooking.
- Identifying geometric shapes around the house.
- Practising measurements using household objects.
- Applying percentages through shopping exercises.

**Why It Is Feasible:**

The module would complement existing digital mathematics practice by encouraging real-world application and family involvement.

**Proposed Implementation:**

- Design a collection of age-appropriate mathematical activities.
- Introduce a weekly activity rotation mechanism.
- Explore backend endpoints such as:

  - `GET /api/home-activities/this-week`
  - `POST /api/home-activities/complete`

- Introduce a proposed `HomeActivityCompletion` model for optional completion tracking.
- Develop a responsive frontend dashboard displaying activity instructions, required materials and estimated completion time.
- Explore completion history and weekly streak tracking.

**Expected Outcome:**

A learning experience that connects mathematical concepts with everyday activities while encouraging parental participation and reducing continuous screen usage.

---

## 6. Your Contribution

The current contribution consists of this onboarding document, repository analysis, identification of code-level issues and proposed improvements to the Tenali platform.

This pull request contains documentation only. The following contributions are planned and have not been implemented as part of this pull request.

### 1. Proposed Fix for Solve Button Usability

**Target File:**

[client/src/App.jsx](../client/src/App.jsx)

**Planned Work:**

- Review the Solve button conditions identified in Section 4.
- Remove unnecessary answer-input restrictions where appropriate.
- Preserve loading conditions and other necessary safeguards.
- Allow learners to request explanations without entering arbitrary answers.

**Planned Validation:**

- Test Solve functionality with empty answer inputs.
- Test normal answer submissions.
- Check loading and repeated-click behaviour.
- Verify that existing question-checking functionality remains unaffected.

### 2. Proposed Standardization of Authentication LocalStorage Keys

**Target Files:**

- [DailyWarmupCard.jsx](../client/src/components/DailyWarmupCard.jsx)
- [WarmupModal.jsx](../client/src/components/WarmupModal.jsx)

**Planned Work:**

- Replace inconsistent `tenali-token` references with the established authentication token access mechanism.
- Ensure the warmup components use the same authentication convention as the rest of the application.
- Preserve the intended behaviour for guest users.

**Planned Validation:**

- Test requests from authenticated users.
- Test requests from unauthenticated users.
- Verify the Authorization header where authentication is required.
- Confirm that the affected warmup functionality behaves as expected.

### 3. Proposed Family Practice Module

**Potential New Files:**

- `server/homeActivities.js`
- `client/src/homeActivities/HomeActivitiesApp.jsx`

**Potential Integration File:**

[server/index.js](../server/index.js)

**Planned Work:**

- Design backend functionality for weekly mathematical activities.
- Explore optional completion tracking and weekly streak calculation.
- Design an appropriate database model.
- Develop an accessible frontend interface.
- Integrate the module with the existing application after maintainer approval.

**Planned Validation:**

- Backend endpoint testing.
- Authentication and input validation testing.
- Frontend usability testing.
- Activity completion and persistence testing.

### Contribution Status

| Contribution | Status |
|---|---|
| Onboarding documentation | Submitted for review |
| Repository analysis | Documented |
| Solve button improvement | Proposed |
| Authentication token standardization | Proposed |
| Relearn Flashcard Practice Engine | Proposed |
| Error Pattern Analysis | Proposed |
| Family Practice Module | Proposed |

Each approved implementation will be submitted through a separate pull request linked to its corresponding issue.

No application source-code modifications, completed feature implementations, compilation results or successful runtime verification are claimed as part of this onboarding pull request.
