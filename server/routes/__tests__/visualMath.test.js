'use strict';

const express = require('express');
const request = require('supertest');
const visualMathRouter = require('../visual-math');

const EXPECTED_EMOJIS = ['🍎', '🍊', '🍋', '🍇', '🍓', '⭐', '🌸', '🦋', '🐣', '🍭', '🧁', '🎈', '🦄', '🐬', '🍕'];
const MOJIBAKE_RE = /ðŸ|â­|\uFFFD/;

const MODES = [
  ['multiply', 'array'],
  ['multiply', 'groups'],
  ['multiply', 'skip'],
  ['multiply', 'product'],
  ['multiply', 'mystery'],
  ['divide', 'share'],
  ['divide', 'grouping'],
  ['divide', 'quotient'],
  ['divide', 'remainder'],
];

describe('visual-math route (#218)', () => {
  const app = express();
  app.use(express.json());
  app.use('/visual-math-api', visualMathRouter);

  test.each(MODES)('returns valid question and uncorrupted emoji for %s/%s', async (type, mode) => {
    const res = await request(app).get(`/visual-math-api/question?type=${type}&mode=${mode}&difficulty=easy`);
    expect(res.status).toBe(200);
    expect(res.body.type).toBe(type);
    expect(res.body.mode).toBe(mode);
    expect(res.body.prompt).toBeTruthy();
    expect(res.body.prompt).not.toMatch(MOJIBAKE_RE);
    expect(res.body.emoji).not.toMatch(MOJIBAKE_RE);

    if (mode === 'skip') {
      expect(res.body.emoji).toBe('🐸');
    } else {
      expect(EXPECTED_EMOJIS).toContain(res.body.emoji);
    }
  });

  test('never emits corrupted emoji encoding across repeated samples', async () => {
    const seen = new Set();
    for (let i = 0; i < 60; i++) {
      const res = await request(app).get('/visual-math-api/question?type=multiply&mode=array&difficulty=easy');
      expect(res.status).toBe(200);
      expect(res.body.emoji).not.toMatch(MOJIBAKE_RE);
      expect(res.body.prompt).not.toMatch(MOJIBAKE_RE);
      expect(EXPECTED_EMOJIS).toContain(res.body.emoji);
      seen.add(res.body.emoji);
    }
    expect(seen.size).toBeGreaterThan(1);
  });

  test('/check validates numeric equality', async () => {
    const ok = await request(app).post('/visual-math-api/check').send({ answer: 12, correctAnswer: 12 });
    expect(ok.status).toBe(200);
    expect(ok.body.correct).toBe(true);

    const bad = await request(app).post('/visual-math-api/check').send({ answer: 9, correctAnswer: 12 });
    expect(bad.status).toBe(200);
    expect(bad.body.correct).toBe(false);
  });
});
