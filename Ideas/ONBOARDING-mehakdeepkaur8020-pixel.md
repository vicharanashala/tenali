# Tenali Contributor Onboarding Document

**Contributor:** Mehakdeep Kaur 
**GitHub Username:** mehakdeepkaur8020-pixel  
**Repository:** https://github.com/vicharanashala/tenali  
**Area of Interest:** Documentation, Frontend, Backend Testing and Code Quality

## 1. What is Tenali?

Tenali is an educational mathematics platform designed to make learning mathematics interactive and engaging. It provides different mathematical puzzles, quizzes, problem-solving activities and conceptual learning experiences.

The platform aims to help students understand mathematical concepts through practice, feedback and interactive activities rather than only memorising formulas.

It includes different mathematical topics, difficulty levels and learning activities. It also uses backend logic to generate questions, check answers and support learning experiences.

## 2. What do you understand by Tenali (as a system)?

I understand Tenali as a full-stack educational platform in which the frontend and backend work together to provide an interactive learning experience.

The main parts of the system are:

- **Frontend:** Built using React and Vite. It provides the user interface through which students interact with quizzes, puzzles and other learning activities.
- **Backend:** Built using Node.js and Express. It handles API requests, question generation, answer checking and other application logic.
- **Database:** MongoDB and Mongoose are used for data storage and database operations.
- **Authentication:** JWT-based authentication is used for handling authenticated requests.
- **Learning activities:** The system provides mathematical puzzles, quizzes, conceptual playgrounds and other interactive features.
- **Real-time functionality:** Socket.IO supports real-time features such as multiplayer activities.

The general flow is that a student interacts with the frontend, the frontend sends a request to the backend, the backend processes the request and communicates with the database when required, and the result is returned to the frontend.

## 3. Current State of the Repository — What Has Been Done So Far

During my initial exploration of the repository, I observed the following:

- The project has separate client and server directories.
- The client uses React, Vite and JavaScript.
- The server uses Node.js and Express.
- The server contains multiple route files for mathematical topics and activities.
- The repository contains different mathematical learning modules, including algebra, geometry, calculus, trigonometry, statistics and other topics.
- The server contains models for storing learner-related information, conceptual sessions and skill mastery information.
- Both client and server have test scripts and test files.
- The server uses Vitest and Supertest for several tests.
- The repository also contains documentation such as README.md, CONTRIBUTING.md, HOWTO_EXTEND.md and SRS.md.

I also explored the server routes, models, test configuration and package files to understand how different parts of the application are organised.

## 4. Gaps Observed in the Code

During my initial codebase exploration, I identified the following areas that could be improved:

### 4.1 API Contract Test Configuration

File: `server/routes/__tests__/apiContract.test.js`

The test file contains comments mentioning different test targets, such as `monolith` and `router`. However, the current `getApp()` implementation always returns the main application using `require('../../index')`.

This suggests that the test-target selection described in the comments is not currently implemented.

**Possible improvement:** Make the test configuration consistent with the intended test targets and ensure the API contract tests can validate the appropriate application structure.

### 4.2 Different Testing Approaches

The repository contains different testing approaches, including Vitest with Supertest, temporary Express servers with Fetch, and Node.js assert-based tests.

These approaches are useful, but contributors may need clearer guidance about when to use each approach.

**Possible improvement:** Provide consistent testing guidelines and examples for writing and running tests.

### 4.3 Large Frontend Components

The frontend contains large components, including `client/src/App.jsx`. Large components can become difficult to maintain and may make changes more challenging.

**Possible improvement:** Continue organising the frontend into smaller, reusable components and modules.

### 4.4 Server Package Metadata

File: `server/package.json`

The package metadata refers to `aryabhata-server` and describes an Aryabhata kids addition application, while `server/index.js` identifies the application as Tenali.

**Possible improvement:** Update the package metadata so that it accurately represents the current project.

### 4.5 Testing and Documentation Improvements

The repository already contains several client-side and server-side tests. However, contributors could benefit from clearer documentation about test organisation, execution and expected coverage.

**Possible improvement:** Improve testing documentation and make it easier for new contributors to understand the existing test structure.

## 5. Ideas for the Project

Based on the gaps identified above, I would like to work on the following improvements:

1. **Improve API contract testing:** Make the test configuration clearer and ensure that the intended test targets are supported.
2. **Improve testing documentation:** Add clear guidelines and examples to help contributors write and execute tests consistently.
3. **Improve frontend maintainability:** Continue modularising large frontend components into smaller reusable components.
4. **Maintain project consistency:** Correct outdated package metadata and improve consistency between project documentation and implementation.
5. **Improve contributor experience:** Make contribution instructions easier to understand for beginners and first-time contributors.

These ideas are based on my initial exploration of the repository and can be refined as I understand more of the codebase.
## 6. Your Contribution

As part of my contribution to Tenali, I plan to complete three GitHub issues. My focus will be on improving documentation, maintainability and project quality.

### Planned Issue 1: Issue #230 — Rewrite the README "Add a New Puzzle" Section

**Goal:** Improve the instructions for adding a new puzzle to Tenali.

**Planned work:**
- Study the existing puzzle structure and related backend routes.
- Understand how puzzle questions are generated and answers are checked.
- Rewrite the README instructions in a clear, beginner-friendly and technically accurate way.
- Include the necessary steps and relevant file references.

### Planned Issue 2: Issue #292 — BKT Documentation Correction

**Goal:** Improve the accuracy and clarity of the documentation related to Bayesian Knowledge Tracing (BKT).

**Planned work:**
- Explore the existing BKT implementation and related documentation.
- Compare the documented behaviour with the actual implementation.
- Identify inaccurate or unclear explanations.
- Update the documentation so that it correctly describes the implementation.

### Planned Issue 3: Issue #243 — Add a Bundle-Size Budget to CI

**Goal:** Improve frontend build monitoring by introducing a bundle-size budget in the Continuous Integration workflow.

**Planned work:**
- Explore the existing frontend build process and CI configuration.
- Understand how the production bundle is generated.
- Check the existing bundle-size information and determine a reasonable budget.
- Implement the bundle-size check in CI, subject to the issue's dependency and maintainer guidance.
- Test the workflow to ensure it behaves as expected.

### Contribution Approach

I plan to work on these issues separately, using individual Git branches and pull requests. Before implementation, I will review the issue discussions and confirm the scope with maintainers where necessary.

My current work has focused on understanding the repository structure, exploring its implementation and identifying possible improvements. The three issues above represent my planned implementation contributions; they should not be considered completed until the corresponding changes are implemented, tested and reviewed.

My overall goal is to make useful contributions while learning the project's architecture, development workflow and contribution standards.