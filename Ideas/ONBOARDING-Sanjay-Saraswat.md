# Tenali contributor onboarding — Sanjay Saraswat

[SanjaySaraswat0](https://github.com/SanjaySaraswat0) · [Merged contribution, PR #581](https://github.com/vicharanashala/tenali/pull/581)

## 1. What is Tenali?

Tenali gives school students somewhere to practise a maths topic when one worked example is not enough. In the matrices exercise, a student can try a calculation, check their answer and ask for the steps if they get stuck. They can practise again with different numbers, and the difficulty can change as they go.

## 2. How I understand Tenali as a system

Take the Matrices tile on the home screen. It opens the exercise in the React client. To get a question at the selected difficulty, the client requests one from `/matrix-api/question`. When the learner submits an answer, the client sends it to `/matrix-api/check`. You can see both requests in the [API contract tests](../server/routes/__tests__/apiContract.test.js).

That distinction mattered for my contribution. Removing a tile stops someone finding the lab from the catalog, but someone with an old bookmark can still open its URL. And although the old lab and the matrix exercise sound related, they use different API routes. The matrix exercise needed to keep working after the lab was removed.

## 3. What the repository already does

The React client is built with Vite. Express serves the production client and handles the puzzle requests. Tenali also has JWT-based authentication, MongoDB for persistent data, a Socket.IO Battle Arena for live matches and a code playground. The [architecture guide](../docs/architecture.md) explains how these fit into the deployment.

For someone changing a topic, three places worth reading together are the [tile list](../client/src/features/tiles.js), the [client routes](../client/src/App.jsx) and the [server entry point](../server/index.js). The [feature guide](../docs/features.md) gives a readable inventory. During development, the [Vite config](../client/vite.config.js) also matters because it forwards API requests to the server.

## 4. Gaps observed in the code

**One test would pass even if the checker rejected its own answer.** In the `POST /check` case in [apiContract.test.js](../server/routes/__tests__/apiContract.test.js), the test gets a question, submits its supplied answer and checks that the response contains a boolean. If the checker returned `{ correct: false }` for that answer, the test would still be green.

**The route-removal tests only exercise the server.** Every case in [removedRoutes.test.js](../server/routes/__tests__/removedRoutes.test.js) sends an HTTP request to an API endpoint. Those checks could all pass while the old `/linear` bookmark still opens a quiz in the browser. That was the case the reviewer asked me to check in PR #439.

## 5. Ideas for the project

For the answer-checking test, I would start with the matrix topic and confirm the request uses the same answer format as the client. Then I would assert that submitting the known answer returns `correct: true`. For a quick check, I would temporarily make the handler reject that answer and confirm the test turns red. Once that works for matrices, I would check the other topics that share the test.

I would turn the browser check from PR #439 into a regression test. Start directly at `/linear`, as a learner with a bookmark would. The test should find the catalog on screen and fail if the old proctored quiz opens. Starting from the home tile would miss the path that caused the problem.

## 6. My contribution

I removed the deprecated Linear Algebra lab from the main app in [PR #581](https://github.com/vicharanashala/tenali/pull/581). The work covered the home tile, the old page routes, the lab’s question bank, three server API prefixes and their Vite proxies. The neighbouring matrix, vector and dot-product exercises still had to work.

One detail I missed in the [first PR](https://github.com/vicharanashala/tenali/pull/439) was the wrapper around `/linear`. The reviewer spotted that the URL could still open a proctored quiz after the lab component was gone. I removed the whole route block, opened the old URL directly and confirmed that it returned to the catalog. Opening the old URL mattered because the missing home tile already looked correct.

On the server side, I added [11 regression cases](../server/routes/__tests__/removedRoutes.test.js). Three check that requests for questions from the retired APIs return 404. The other eight check that questions from surviving endpoints still return 200. PR #581 was merged on 30 December 2026 and closed issues [#224](https://github.com/vicharanashala/tenali/issues/224), [#225](https://github.com/vicharanashala/tenali/issues/225) and [#226](https://github.com/vicharanashala/tenali/issues/226).
