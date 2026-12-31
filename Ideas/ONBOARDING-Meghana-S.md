# Contributor Onboarding Document — Tenali

**Contributor Name:** Meghana S  
**GitHub Username:** [meghanasp309](https://github.com/meghanasp309)  
**Team Status:** Working with R. Yeshwanth ([yeshu-007](https://github.com/yeshu-007))  
**Submission:** Individual onboarding  
**File Name:** ONBOARDING-Meghana-S.md  
**Document Date:** December 29, 2026  
**Target Directory:** `Ideas/`

---

## 1. What is Tenali?

Tenali helps school students practise mathematics at different levels. A student who knows that 12 divided by 3 is 4 may still find it difficult to draw three equal groups. A visual exercise gives that student another way to understand division.

### The Problem It Solves

1. **Repeated questions.** A student can remember an answer without understanding the method. Generated puzzles let students apply the same method to new numbers.
2. **Different learning speeds.** A class can work on the same topic while individual students need different levels of difficulty. Adaptive practice uses earlier answers to guide what comes next.
3. **Delayed feedback.** A worked explanation can help students revisit a mistake while they still remember how they reached their answer.

---

## 2. What do you understand by Tenali (as a system)?

I think of a practice session as a sequence of choices. First the student has to find the right activity. Then the application presents a question, checks the response and offers feedback. Even a well-designed exercise is hard to use if students cannot tell where to start.

### System Architecture Overview

```mermaid
flowchart TD
    A["React and Vite client"] -->|HTTP requests| B["Node.js and Express server"]
    A <-->|Socket.IO events| C["Battle Arena"]
    B --> D["Question generation and answer checking"]
    B --> E["Learner intelligence and attempt processing"]
    E -->|Mongoose| F["MongoDB"]
    B -->|Accounts and progress| F
```

### Key Roles & Personas

- **Students** choose topics, answer questions and use feedback to improve.
- **Maintainers** look after the content, navigation, server routes and release process.

### Main System Entities & Subsystems

1. **Puzzle types and difficulty tiers.** The type determines the skill being practised. The difficulty level affects the challenge within that skill.
2. **Accounts and sessions.** Authentication allows the application to associate progress with a learner.
3. **Attempt processing.** Supported activities send results to the learner intelligence layer, which can inform future practice.
4. **Battle Arena and code playground.** Students can compete in real time or practise programming in a separate environment.

### High-Level Data Flow — Example: Solving a Math Problem

Suppose a student needs to share 12 pencils equally among three friends.

1. The client requests a question for the chosen activity and difficulty.
2. The server generates the question and the client displays it.
3. The student enters 4. The answer checker evaluates the response.
4. A worked explanation could show three groups of four pencils and ask the student to check that they add up to 12.
5. Where attempt tracking is enabled, the result can guide later practice.

---

## 3. Current State of the Repository — What Has Been Done So Far

### Technical Infrastructure & Stack

| Area | Current implementation |
| --- | --- |
| Frontend | React and Vite. The [tile registry](../client/src/features/tiles.js) lists activities and [App.jsx](../client/src/App.jsx) maps modes to views. |
| Backend | [Node.js and Express](../server/index.js) handle requests. Socket.IO supports multiplayer events. |
| Authentication and storage | JWT supports authentication. Mongoose connects the application to MongoDB for persistence. |
| Learning progress | Both the [server entry point](../server/index.js) and [concept sessions](../server/conceptSession.js) call attempt processing. |
| Deployment | The [README](../README.md) describes the tenali-root branch used for the public site. Contributor changes target main. |

### Implemented Feature Inventory

The [onboarding guide](../docs/onboarding.md) lists 93 puzzle types. Tenali also includes adaptive difficulty, step-by-step explanations, daily warmups, visual labs, multiplayer battles and a code playground. The README lists 7,662 vocabulary words and 991 general knowledge questions.

### Proposed Features Not Currently Implemented in This PR

My proposals concern how students find visual activities and how maintainers check navigation. This PR contains documentation only.

---

## 4. Gaps Observed in the Code

These observations are based on the source and issue descriptions. I have not reproduced them in a running application.

### Gap 1: Finding the standalone Visual Math activity

**Where**

[App.jsx](../client/src/App.jsx) maps `visual-math` to `VisualMathApp`. The [tile registry](../client/src/features/tiles.js) has a `math-lab` entry but no separate `visual-math` tile.

**What**

[Issue #218](https://github.com/vicharanashala/tenali/issues/218) describes a direct entry through `?mode=visual-math`. The similarly named hub opens a different view. A maintainer still needs to decide whether the standalone activity should be offered separately.

**Why It Matters**

A student starting from the home screen may miss the activity. Adding another tile without comparing the two experiences could also make the choice confusing.

### Gap 2: Finding division practice inside the visual lab

**Where**

The [tile registry](../client/src/features/tiles.js) names the hub “Visual Learning Universe”. In [App.jsx](../client/src/App.jsx), `MathLabHubApp` lists `visual-math-lab-redux` under “Multiplication & division”. [labRoutes.js](../server/labRoutes.js) contains its generate and check routes.

**What**

[Issue #248](https://github.com/vicharanashala/tenali/issues/248) reports a missing entry. The current code already lists the activity inside the hub. The home tile subtitle mentions visual, mensuration and addition labs but leaves out multiplication and division.

**Why It Matters**

A learner looking for division might skip the hub. The first question is whether the existing route works and is easy to recognise.

---

## 5. Ideas for the Project

### Idea 1: Give the standalone activity a clear purpose [Medium Effort]

**What**

Compare the two activities using the same division task before deciding whether to add another entry.

**Why It Is Feasible**

Both modes already have entries in the application. A comparison can start without modifying the code.

**Proposed Implementation**

Record what students see, what they can manipulate and how each activity explains a wrong answer. Share the comparison with maintainers before changing navigation.

**Expected Outcome**

A documented reason to keep both experiences or concentrate on one.

### Idea 2: Describe the maths on the home tile [Small Effort]

**What**

Try the subtitle “Multiplication, division, addition and measurement” for the existing hub.

**Why It Is Feasible**

The tile text is defined in the registry. A wording change can be tested independently of the question generator.

**Proposed Implementation**

Check that the activities open correctly, compare the current and proposed labels on a phone-sized screen and ask a learner to find division practice.

**Expected Outcome**

Students can identify the relevant tile without opening several unrelated activities.

### Idea 3: Add a navigation check for new labs [Small Effort]

**What**

Record how a student reaches each new lab from the homepage.

**Why It Is Feasible**

Reviewers can use the same short checklist for each lab.

**Proposed Implementation**

Record the starting tile, any intermediate menu, the destination and the return path. Allow intentionally hidden modes to carry a short explanation.

**Expected Outcome**

Reviewers can distinguish an activity inside a hub from one with no visible entry.

---

## 6. Your Contribution

I worked with R. Yeshwanth on the joint onboarding document in [PR #579](https://github.com/vicharanashala/tenali/pull/579). Yeshwanth submitted that PR through `yeshu-007`. This individual document includes a proposed comparison of the two visual maths activities and a navigation checklist.

### 1. Proposed Visual Math Comparison

**Target Files**

[App.jsx](../client/src/App.jsx) and [labRoutes.js](../server/labRoutes.js)

**Planned Work**

Compare the two activities and document which learning task each supports. Discuss the findings on the relevant issues before proposing a code change.

**Planned Validation**

Try a correct answer and an incorrect answer in each activity. Record the visual feedback and whether a learner can retry.

### 2. Proposed Home Tile Improvement

**Target File**

[tiles.js](../client/src/features/tiles.js)

**Planned Work**

Check the existing hub route and propose a clearer subtitle if it leads to the expected activity.

**Planned Validation**

Check the home grid and menu separately. Confirm that the text fits on a small screen and the activity can be reached by keyboard.

### 3. Proposed Navigation Checklist

| Check | Action | Evidence to record |
| --- | --- | --- |
| Discovery | Start at home and look for division practice. | Labels and number of selections needed. |
| Direct access | Open `?mode=visual-math` and `/visual-math-lab-redux` separately. Refresh each page. | Which view opens and whether it remains usable. |
| Learning value | Try one division task in each activity. | What the student does and what feedback appears. |
| Return path | Go home and reopen the activity using the keyboard. | Destination and visible keyboard focus. |

### Contribution Status

| Contribution | Status |
| --- | --- |
| Joint onboarding document | Merged in PR #579 through Yeshwanth’s account |
| Individual onboarding and navigation checklist | Included in this document |
| Comparison of running activities | Planned |
| Home tile changes | Proposed |
| Runtime and usability checks | Pending |

No application code has been changed or tested as part of this document. Any future implementation will be submitted separately, with one pull request per agreed issue.
