'use strict';
// Regression tests for Random Mix grading.
//
// Random Mix posts each question back to its topic's /check endpoint with the
// player's input. Several checkers read the input from `answer`, which the
// question already carries as the correct answer, so Random Mix used to send
// `userAnswer` and get every answer graded correct (addition, basicarith,
// multiply, quadratic, indices, sequences, ratio). Fractions were never graded
// at all, and hard ratio questions returned a 500.
//
// These tests build requests with the client's own payload builder
// (client/src/randomMix.js) and send them to the real checkers.

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret-not-the-default-0123456789abcdef';
process.env.MONGO_URI = 'mongodb://127.0.0.1:1/none';

const request = require('supertest');

const app = require('../index');

const DIFFICULTIES = ['easy', 'medium', 'hard', 'extrahard'];
const SAMPLES = 3;
const WRONG = '999999';

let RANDOM_MIX_TOPICS;
let buildRandomMixCheckPayload;

beforeAll(async () => {
  ({ RANDOM_MIX_TOPICS, buildRandomMixCheckPayload } = await import('../../client/src/randomMix.js'));
});

async function getQuestion(api, difficulty) {
  const res = await request(app).get(`/${api}/question`).query({ difficulty });
  expect(res.status).toBe(200);
  expect(res.type).toBe('application/json');
  return res.body;
}

function check(api, body) {
  return request(app).post(`/${api}/check`).send(body);
}

describe('Random Mix grading', () => {
  it('covers the Random Mix topic list', () => {
    expect(RANDOM_MIX_TOPICS.length).toBeGreaterThan(40);
  });

  it('rejects a wrong answer on every topic and difficulty', async () => {
    const failures = [];
    for (const topic of RANDOM_MIX_TOPICS) {
      for (const difficulty of DIFFICULTIES) {
        for (let i = 0; i < SAMPLES; i++) {
          const question = await getQuestion(topic.api, difficulty);
          const res = await check(topic.api, buildRandomMixCheckPayload(topic, question, WRONG));
          if (res.status >= 500) failures.push(`${topic.api} [${difficulty}]: HTTP ${res.status}`);
          else if (res.body.correct === true) failures.push(`${topic.api} [${difficulty}]: wrong answer accepted`);
        }
      }
    }
    expect([...new Set(failures)]).toEqual([]);
  }, 60000);

  it('accepts the correct answer on topics whose checker reads `answer`', async () => {
    const topics = RANDOM_MIX_TOPICS.filter((t) => t.answerField === 'answer');
    expect(topics.map((t) => t.key)).toEqual(
      expect.arrayContaining(['addition', 'basicarith', 'multiply', 'quadratic', 'indices', 'sequences', 'ratio']),
    );
    const failures = [];
    for (const topic of topics) {
      for (const difficulty of DIFFICULTIES) {
        const question = await getQuestion(topic.api, difficulty);
        // Only plain numbers are typed as-is; e.g. indices shows `p¹⁵` but expects `15`.
        if (!/^-?\d+(\.\d+)?$/.test(String(question.answer))) continue;
        const res = await check(topic.api, buildRandomMixCheckPayload(topic, question, String(question.answer)));
        if (res.body.correct !== true) failures.push(`${topic.api} [${difficulty}] answer=${question.answer}`);
      }
    }
    expect(failures).toEqual([]);
  });

  it('grades typed fractions, including mixed numbers', async () => {
    const topic = RANDOM_MIX_TOPICS.find((t) => t.key === 'fractionadd');
    for (const difficulty of DIFFICULTIES) {
      for (let i = 0; i < SAMPLES; i++) {
        const question = await getQuestion(topic.api, difficulty);
        const wrong = await check(topic.api, buildRandomMixCheckPayload(topic, question, WRONG));
        expect(wrong.status).toBe(200);
        expect(wrong.body.correct).toBe(false);

        // The response's display is the expected answer in the format players type.
        const right = await check(topic.api, buildRandomMixCheckPayload(topic, question, wrong.body.display));
        expect({ difficulty, display: wrong.body.display, correct: right.body.correct })
          .toEqual({ difficulty, display: wrong.body.display, correct: true });
      }
    }
  });

  it('returns null for input that is not a fraction, so the client can ask again', () => {
    const topic = RANDOM_MIX_TOPICS.find((t) => t.key === 'fractionadd');
    expect(buildRandomMixCheckPayload(topic, { n1: 1, d1: 2, n2: 1, d2: 3 }, 'abc')).toBeNull();
    expect(buildRandomMixCheckPayload(topic, { n1: 1, d1: 2, n2: 1, d2: 3 }, '1/0')).toBeNull();
  });
});

describe('checker robustness', () => {
  it('ratio-api grades a numeric `answer` instead of crashing', async () => {
    const question = await getQuestion('ratio-api', 'hard');
    expect(typeof question.answer).toBe('number');
    const res = await check('ratio-api', { ...question, answer: Number(question.answer) });
    expect(res.status).toBe(200);
    expect(res.body.correct).toBe(true);
  });

  it('ratio-api rejects a wrong answer to a direct-proportion question (standalone payload)', async () => {
    // The checker used to read the expected value from `answer`, which is the
    // player's input, so every number was graded correct.
    const question = await getQuestion('ratio-api', 'hard');
    expect(question.type).toBe('direct');
    const wrong = await check('ratio-api', { ...question, answer: String(question.answer + 1) });
    expect(wrong.body.correct).toBe(false);
    const right = await check('ratio-api', { ...question, answer: String(question.answer) });
    expect(right.body.correct).toBe(true);
  });

  it('polymul-api grades a missing userCoeffs as incorrect instead of crashing', async () => {
    const question = await getQuestion('polymul-api', 'easy');
    const res = await check('polymul-api', { p1: question.p1, p2: question.p2 });
    expect(res.status).toBe(200);
    expect(res.body.correct).toBe(false);
  });

  it('polymul-api still grades the right coefficients as correct', async () => {
    const question = await getQuestion('polymul-api', 'medium');
    const res = await check('polymul-api', { p1: question.p1, p2: question.p2, userCoeffs: question.product });
    expect(res.body.correct).toBe(true);
  });

  it('concept-api serves a question at every difficulty', async () => {
    for (const difficulty of DIFFICULTIES) {
      const res = await request(app).get('/concept-api/question').query({ difficulty });
      expect({ difficulty, status: res.status }).toEqual({ difficulty, status: 200 });
      expect(res.body.question).toBeTruthy();
    }
  });
});
