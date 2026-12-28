'use strict';
// Regression tests for the Daily Warmup review fixes:
//  - topic keys from the real app (e.g. 'bounds-easy') are normalised
//  - the weekly streak resets after a missed week
//  - the spacing ladder moves at most one rung per topic per session
//  - XP/coins are awarded once per day, and never to guests
//  - spacingLadder is part of the user schema, so it is actually saved

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret-not-the-default-0123456789abcdef';
process.env.MONGO_URI = 'mongodb://127.0.0.1:1/none';

const express = require('express');
const request = require('supertest');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');

const auth = require('../auth');
const reviewRouter = require('../routes/review');
const {
  normalizeTopic,
  selectWarmupTopics,
  generateWarmupQuestion,
  normalizeWeeklyHabit,
  updateLadderForSession,
  isoWeeksBetween,
  getIsoWeek,
} = require('../lib/dailyWarmup');

const app = express();
app.use('/api/review', reviewRouter);

const WEEK_MS = 7 * 86400000;

describe('normalizeTopic', () => {
  it('turns real app topic keys into the bare topic', () => {
    expect(normalizeTopic('bounds-easy')).toBe('bounds');
    for (const suffix of ['started', 'easy', 'medium', 'hard', 'extrahard', 'adaptive', 'gold']) {
      expect(normalizeTopic(`lineq-${suffix}`)).toBe('lineq');
    }
    expect(normalizeTopic('addition-api')).toBe('addition');
    expect(normalizeTopic('  Percent-Hard ')).toBe('percent');
    expect(normalizeTopic(null)).toBe('');
  });

  it('is used when choosing topics and generating questions', () => {
    const picked = selectWarmupTopics([{ topic: 'percent-easy' }, { topic: 'percent-started' }], 3);
    expect(picked[0].topic).toBe('percent');
    // Both keys are the same topic, so it is chosen once.
    expect(picked.filter(p => p.topic === 'percent')).toHaveLength(1);
    // Previously fell through to the generic arithmetic question.
    expect(generateWarmupQuestion('percent-medium').topic).toBe('percentages');
    expect(generateWarmupQuestion('lineq-hard').topic).toBe('lineq');
  });
});

describe('weekly streak', () => {
  it('counts ISO weeks across a year boundary', () => {
    expect(isoWeeksBetween('2026-W51', '2026-W52')).toBe(1);
    expect(isoWeeksBetween('2025-W52', '2026-W01')).toBe(1);
    expect(isoWeeksBetween('2026-W40', '2026-W52')).toBe(12);
  });

  it('keeps the streak when last week met the target', () => {
    const lastWeek = getIsoWeek(new Date(Date.now() - WEEK_MS));
    const habit = normalizeWeeklyHabit({
      currentWeekYear: lastWeek, activeDaysThisWeek: ['a', 'b', 'c'], weeklyStreak: 4,
    });
    expect(habit.weeklyStreak).toBe(4);
    expect(habit.activeDaysThisWeek).toEqual([]);
  });

  it('resets the streak after a gap of whole weeks, even if the last active week met the target', () => {
    const monthAgo = getIsoWeek(new Date(Date.now() - 5 * WEEK_MS));
    const habit = normalizeWeeklyHabit({
      currentWeekYear: monthAgo, activeDaysThisWeek: ['a', 'b', 'c'], weeklyStreak: 4,
    });
    expect(habit.weeklyStreak).toBe(0);
  });
});

describe('updateLadderForSession', () => {
  it('moves a topic up one rung, not three, for three correct answers in one session', () => {
    const results = [1, 2, 3].map(() => ({ topic: 'addition', isCorrect: true }));
    const { ladder, updates } = updateLadderForSession({}, results);
    expect(ladder.addition.rung).toBe(1);
    expect(updates).toHaveLength(1);
  });

  it('moves a topic down if any answer on it was wrong', () => {
    const start = { addition: { rung: 2 } };
    const results = [
      { topic: 'addition', isCorrect: true },
      { topic: 'addition-easy', isCorrect: false },
    ];
    expect(updateLadderForSession(start, results).ladder.addition.rung).toBe(1);
  });

  it('handles each topic separately', () => {
    const { ladder } = updateLadderForSession({}, [
      { topic: 'addition', isCorrect: true },
      { topic: 'fractions', isCorrect: false },
    ]);
    expect(ladder.addition.rung).toBe(1);
    expect(ladder.fractions.rung).toBe(0);
  });
});

describe('POST /api/review/daily-warmup/complete', () => {
  const results = [
    { topic: 'addition', isCorrect: true },
    { topic: 'addition', isCorrect: true },
  ];

  afterEach(() => vi.restoreAllMocks());

  it('gives guests no XP', async () => {
    const res = await request(app).post('/api/review/daily-warmup/complete').send({ results });
    expect(res.status).toBe(200);
    expect(res.body.xpAwarded).toBe(0);
    expect(res.body.spacingLadder.addition.rung).toBe(1);
  });

  it('does not move the ladder again on a repeat same-day completion', async () => {
    const guestHabit = { currentWeekYear: getIsoWeek(), activeDaysThisWeek: [], lastWarmupCompletedAt: new Date() };
    const guestLadder = { addition: { rung: 1 } };
    const res = await request(app).post('/api/review/daily-warmup/complete')
      .send({ results, guestHabit, guestLadder });
    expect(res.body.alreadyCompletedToday).toBe(true);
    expect(res.body.spacingLadder.addition.rung).toBe(1);
    expect(res.body.ladderUpdates).toEqual([]);
  });

  it('awards a logged-in user XP and coins once per day, and saves the ladder', async () => {
    const user = {
      username: 'learner', xp: 100, coins: 500, totalSolved: 0,
      weeklyHabit: {}, spacingLadder: {},
      markModified: vi.fn(), save: vi.fn().mockResolvedValue(),
    };
    vi.spyOn(mongoose.connection, 'readyState', 'get').mockReturnValue(1);
    vi.spyOn(auth.User, 'findById').mockResolvedValue(user);
    const token = jwt.sign({ sub: 'learner', username: 'learner' }, auth.JWT_SECRET);

    const first = await request(app).post('/api/review/daily-warmup/complete')
      .set('Authorization', `Bearer ${token}`).send({ results });
    expect(first.body.xpAwarded).toBe(15);
    expect(user.xp).toBe(115);
    expect(user.coins).toBe(515);
    expect(user.totalSolved).toBe(2);
    expect(user.spacingLadder.addition.rung).toBe(1);
    expect(user.markModified).toHaveBeenCalledWith('spacingLadder');

    const second = await request(app).post('/api/review/daily-warmup/complete')
      .set('Authorization', `Bearer ${token}`).send({ results });
    expect(second.body.xpAwarded).toBe(0);
    expect(second.body.alreadyCompletedToday).toBe(true);
    expect(user.xp).toBe(115);
    expect(user.coins).toBe(515);
    expect(user.totalSolved).toBe(2);
    expect(user.spacingLadder.addition.rung).toBe(1);
  });
});

describe('user schema', () => {
  it('has a spacingLadder path, so the ladder is not dropped on save', () => {
    expect(auth.User.schema.path('spacingLadder')).toBeTruthy();
    const doc = new auth.User({ username: 'x', spacingLadder: { addition: { rung: 2 } } });
    expect(doc.spacingLadder.addition.rung).toBe(2);
  });
});
