'use strict';

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

// Regression & security tests for Read Tenali's Mind API routes:
//   - POST /api/mindreader/start   (no conceptId leak, locked world, worldId-scoped level unlock)
//   - GET  /api/mindreader/worlds  (unlocked reflects user XP)
//   - POST /api/mindreader/end     (repeated self-reported wins do not inflate MRR)
//   - POST /api/mindreader/equip   (400 unknown skin, 403 locked skin, 200 unlocked skin)
//   - Additional Mind Reader API routes (/config, /next, Guess Mind, Reverse Mind Reader)
//   - Centralized auth & JWT enforcement (TENALI_SEED_USERS, no hardcoded defaults)

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret-not-the-default-0123456789abcdef';
process.env.MONGO_URI = 'mongodb://127.0.0.1:1/none';
process.env.MONGO_CONNECT_ATTEMPTS = '1';
process.env.TENALI_SEED_USERS = 'mr_user:pw-user,mr_admin:pw-admin:admin';

const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const request = require('supertest');
mongoose.set('bufferTimeoutMS', 1000);

const auth = require('../auth');
vi.spyOn(auth, 'connectMongo').mockRejectedValue(new Error('disabled in offline unit test'));
const app = require('../index');
const { CONCEPTS } = require('../mindReaderKB');

function makeToken(userId, username) {
  return jwt.sign({ sub: userId, username, role: 'user' }, auth.JWT_SECRET, { expiresIn: '1h' });
}

function makeFakeUser(overrides = {}) {
  return {
    _id: '507f1f77bcf86cd799439011',
    username: 'mr_test_user',
    xp: 0,
    mrr: 1000,
    mindReaderGamesToday: 0,
    lastMindReaderGameDate: new Date().toDateString(),
    unlockedSkins: ['Classic Tenali'],
    equippedSkin: 'classic',
    equippedTitle: 'Novice Reader',
    worldProgress: [{ worldId: 'number_kingdom', unlocked: true }],
    levelProgress: [],
    save: vi.fn().mockResolvedValue(true),
    ...overrides,
  };
}

describe('Mind Reader security & progression regressions', () => {
  let origReadyStateDesc;

  beforeEach(() => {
    origReadyStateDesc = Object.getOwnPropertyDescriptor(mongoose.connection, 'readyState');
    Object.defineProperty(mongoose.connection, 'readyState', {
      configurable: true,
      get: () => 1,
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    if (origReadyStateDesc) {
      Object.defineProperty(mongoose.connection, 'readyState', origReadyStateDesc);
    } else {
      delete mongoose.connection.readyState;
    }
  });

  describe('POST /api/mindreader/start', () => {
    it('does NOT return conceptId in the response payload', async () => {
      const user = makeFakeUser({ xp: 0 });
      vi.spyOn(auth.User, 'findById').mockResolvedValue(user);

      const res = await request(app)
        .post('/api/mindreader/start')
        .set('Authorization', `Bearer ${makeToken(user._id, user.username)}`)
        .send({ worldId: 'number_kingdom', levelNum: 1 });

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('gameId');
      expect(res.body).toHaveProperty('clue');
      expect(res.body).not.toHaveProperty('conceptId');
    });

    it('rejects starting a level in a locked kingdom when player lacks required XP', async () => {
      const user = makeFakeUser({ xp: 100 }); // arithmetic_kingdom requires 500 XP
      vi.spyOn(auth.User, 'findById').mockResolvedValue(user);

      const res = await request(app)
        .post('/api/mindreader/start')
        .set('Authorization', `Bearer ${makeToken(user._id, user.username)}`)
        .send({ worldId: 'arithmetic_kingdom', levelNum: 1 });

      expect(res.status).toBe(403);
      expect(res.body.error).toMatch(/World locked/i);
    });

    it('enforces worldId scoping so completing level 1 in one kingdom does not unlock level 2 in another', async () => {
      const user = makeFakeUser({
        xp: 600, // enough for arithmetic_kingdom (500 XP)
        levelProgress: [
          { worldId: 'number_kingdom', levelNum: 1, conceptId: 'whole_numbers', starsEarned: 3 },
        ],
      });
      vi.spyOn(auth.User, 'findById').mockResolvedValue(user);
      const token = makeToken(user._id, user.username);

      // Level 2 in number_kingdom IS unlocked because level 1 in number_kingdom is complete.
      const sameWorld = await request(app)
        .post('/api/mindreader/start')
        .set('Authorization', `Bearer ${token}`)
        .send({ worldId: 'number_kingdom', levelNum: 2 });
      expect(sameWorld.status).toBe(200);

      // Level 2 in arithmetic_kingdom MUST be rejected because level 1 in arithmetic_kingdom is NOT complete.
      const otherWorld = await request(app)
        .post('/api/mindreader/start')
        .set('Authorization', `Bearer ${token}`)
        .send({ worldId: 'arithmetic_kingdom', levelNum: 2 });
      expect(otherWorld.status).toBe(403);
      expect(otherWorld.body.error).toMatch(/Previous level not completed/i);
    });
  });

  describe('GET /api/mindreader/worlds', () => {
    it('returns unlocked: true for kingdoms within player XP and unlocked: false above it', async () => {
      const user = makeFakeUser({ xp: 0 });
      vi.spyOn(auth.User, 'findById').mockResolvedValue(user);

      const res = await request(app)
        .get('/api/mindreader/worlds')
        .set('Authorization', `Bearer ${makeToken(user._id, user.username)}`);

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body.worlds)).toBe(true);

      const numberKingdom = res.body.worlds.find(w => w.worldId === 'number_kingdom');
      const arithmeticKingdom = res.body.worlds.find(w => w.worldId === 'arithmetic_kingdom');
      expect(numberKingdom?.unlocked).toBe(true);
      expect(arithmeticKingdom?.unlocked).toBe(false);
    });
  });

  describe('POST /api/mindreader/end', () => {
    it('does NOT increase MRR rating when outcome: "win" is submitted repeatedly', async () => {
      const user = makeFakeUser({ mrr: 1000 });
      vi.spyOn(auth.User, 'findById').mockResolvedValue(user);
      vi.spyOn(auth.MindReaderAnalytic, 'create').mockResolvedValue({});
      const token = makeToken(user._id, user.username);

      const first = await request(app)
        .post('/api/mindreader/end')
        .set('Authorization', `Bearer ${token}`)
        .send({ outcome: 'win', concept: 'Prime Numbers', questionsCount: 5, predictionsMade: [] });
      const second = await request(app)
        .post('/api/mindreader/end')
        .set('Authorization', `Bearer ${token}`)
        .send({ outcome: 'win', concept: 'Prime Numbers', questionsCount: 5, predictionsMade: [] });

      expect(first.status).toBe(200);
      expect(second.status).toBe(200);
      expect(first.body.mrr).toBe(1000);
      expect(second.body.mrr).toBe(1000);
      expect(user.mrr).toBe(1000);
    });
  });

  describe('POST /api/mindreader/equip', () => {
    it('returns 400 for an unknown skin ID', async () => {
      const user = makeFakeUser({ unlockedSkins: ['Classic Tenali'] });
      vi.spyOn(auth.User, 'findById').mockResolvedValue(user);

      const res = await request(app)
        .post('/api/mindreader/equip')
        .set('Authorization', `Bearer ${makeToken(user._id, user.username)}`)
        .send({ skin: 'nonexistent_skin' });

      expect(res.status).toBe(400);
    });

    it('returns 403 for a valid skin the player has not unlocked', async () => {
      const user = makeFakeUser({ unlockedSkins: ['Classic Tenali'] });
      vi.spyOn(auth.User, 'findById').mockResolvedValue(user);

      const res = await request(app)
        .post('/api/mindreader/equip')
        .set('Authorization', `Bearer ${makeToken(user._id, user.username)}`)
        .send({ skin: 'royal' });

      expect(res.status).toBe(403);
      expect(res.body.error).toMatch(/not unlocked/i);
    });

    it('succeeds for a skin the player has unlocked', async () => {
      const user = makeFakeUser({ unlockedSkins: ['Classic Tenali', 'Royal Robes'] });
      vi.spyOn(auth.User, 'findById').mockResolvedValue(user);

      const res = await request(app)
        .post('/api/mindreader/equip')
        .set('Authorization', `Bearer ${makeToken(user._id, user.username)}`)
        .send({ skin: 'royal' });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.equippedSkin).toBe('royal');
      expect(user.equippedSkin).toBe('royal');
    });
  });
});

describe('Mind Reader HTTP endpoints', () => {
  it('serves /api/mindreader/config and /api/mindreader/next', async () => {
    const cfg = await request(app).get('/api/mindreader/config');
    expect(cfg.status).toBe(200);
    expect(cfg.body.maxQuestions).toBe(20);

    const next = await request(app)
      .post('/api/mindreader/next')
      .send({ history: [], incorrectPredictions: [] });
    expect(next.status).toBe(200);
    expect(next.body.nextQuestion).toBeTruthy();

    const impossible = await request(app)
      .post('/api/mindreader/next')
      .send({
        history: [
          { questionId: 'q_geometry', answer: 'yes' },
          { questionId: 'q_geometry', answer: 'no' },
        ],
        incorrectPredictions: [],
      });
    expect(impossible.status).toBe(409);

    const exhausted = await request(app)
      .post('/api/mindreader/next')
      .send({
        history: [],
        incorrectPredictions: CONCEPTS.map((c) => c.name),
      });
    expect(exhausted.status).toBe(404);
  });

  it('handles /api/mindreader/end cheat detection, recommendations, and /api/mindreader/equip title updates without inflating MRR', async () => {
    await auth.seedUsers();
    const loginRes = await request(app)
      .post('/api/auth/login')
      .send({ username: 'mr_user', password: 'pw-user' });
    const token = loginRes.body.token;

    // Equip updates title and already-unlocked classic skin on authenticated in-memory profile
    const equipRes = await request(app)
      .post('/api/mindreader/equip')
      .set('Authorization', `Bearer ${token}`)
      .send({ skin: 'classic', title: 'Court Sage' });
    expect(equipRes.status).toBe(200);
    expect(equipRes.body.equippedSkin).toBe('classic');
    expect(equipRes.body.equippedTitle).toBe('Court Sage');

    // Legitimate self-reported win keeps MRR unchanged (1000) and returns recommendations
    const winRes = await request(app)
      .post('/api/mindreader/end')
      .set('Authorization', `Bearer ${token}`)
      .send({
        outcome: 'win',
        concept: 'Prime Number',
        questionsCount: 6,
        predictionsMade: ['Matrix'],
        scope: 'curriculum',
      });
    expect(winRes.status).toBe(200);
    expect(winRes.body.cheated).toBe(false);
    expect(winRes.body.mrr).toBe(1000);
    expect(winRes.body.recommendations).toBeTruthy();

    // Cheat detection when player rejects a prediction then claims it as their secret
    const cheatRes = await request(app)
      .post('/api/mindreader/end')
      .set('Authorization', `Bearer ${token}`)
      .send({
        outcome: 'win',
        concept: 'Prime Number',
        questionsCount: 6,
        predictionsMade: ['Prime Number'],
        scope: 'curriculum',
      });
    expect(cheatRes.status).toBe(200);
    expect(cheatRes.body.cheated).toBe(true);
    expect(cheatRes.body.mrr).toBe(1000);
  });

  it('serves Guess Mind (/api/mindreader/worlds, start, next-clue, use-hint, submit-guess)', async () => {
    const worlds = await request(app).get('/api/mindreader/worlds');
    expect(worlds.status).toBe(200);
    expect(Array.isArray(worlds.body.worlds)).toBe(true);
    expect(worlds.body.worlds.length).toBe(7);

    const start = await request(app)
      .post('/api/mindreader/start')
      .send({ levelNum: 1, worldId: 'number_kingdom' });
    expect(start.status).toBe(200);
    expect(start.body.gameId).toBeTruthy();
    expect(start.body).not.toHaveProperty('conceptId');
    expect(start.body.options.length).toBe(4);
    expect(start.body.clueIndex).toBe(0);
    expect(start.body.hintsRemaining).toBe(3);

    const gameId = start.body.gameId;

    const clue = await request(app).post('/api/mindreader/next-clue').send({ gameId });
    expect(clue.status).toBe(200);
    expect(clue.body.clueIndex).toBe(1);

    const hint = await request(app).post('/api/mindreader/use-hint').send({ gameId });
    expect(hint.status).toBe(200);
    expect(hint.body.hintsRemaining).toBe(2);

    const guess = await request(app)
      .post('/api/mindreader/submit-guess')
      .send({ gameId, guess: start.body.options[0] });
    expect(guess.status).toBe(200);
    expect(typeof guess.body.correct).toBe('boolean');
  });

  it('serves Reverse Mind Reader (/api/game/start, question, hint, guess)', async () => {
    const startEasy = await request(app).post('/api/game/start').send({});
    expect(startEasy.status).toBe(200);
    expect(startEasy.body.difficulty).toBe('easy');
    expect(startEasy.body.questionsRemaining).toBe(15);
    expect(startEasy.body.hintsRemaining).toBe(3);

    const startHard = await request(app)
      .post('/api/game/start')
      .send({ difficulty: 'hard', allowedCategories: ['Geometry'] });
    expect(startHard.status).toBe(200);
    expect(startHard.body.questionsRemaining).toBe(6);
    expect(startHard.body.hintsRemaining).toBe(1);

    const gameId = startHard.body.gameId;

    const q1 = await request(app)
      .post('/api/game/question')
      .send({ gameId, questionId: 'q_is_number' });
    expect(q1.status).toBe(200);
    expect(['yes', 'no', 'dontknow']).toContain(q1.body.answer);
    expect(q1.body.questionsRemaining).toBe(5);

    const qDup = await request(app)
      .post('/api/game/question')
      .send({ gameId, questionId: 'q_is_number' });
    expect(qDup.status).toBe(400);

    const h1 = await request(app).post('/api/game/hint').send({ gameId });
    expect(h1.status).toBe(200);
    expect(h1.body.hintsRemaining).toBe(0);

    const h2 = await request(app).post('/api/game/hint').send({ gameId });
    expect(h2.status).toBe(400);

    const guessRes = await request(app)
      .post('/api/game/guess')
      .send({ gameId, guess: 'Not A Real Concept', winStreak: 2 });
    expect(guessRes.status).toBe(200);
    expect(guessRes.body.correct).toBe(false);

    const afterEnd = await request(app)
      .post('/api/game/guess')
      .send({ gameId, guess: 'Prime Number' });
    expect(afterEnd.status).toBe(404);
  });
});

describe('Mind Reader centralized auth & JWT', () => {
  it('rejects hardcoded default accounts and authenticates TENALI_SEED_USERS with centralized JWT', async () => {
    await auth.seedUsers();

    // Removed hardcoded accounts must NOT authenticate
    for (const [username, password] of [
      ['admin', 'tenaliadmin'],
      ['sudarshan', 'sherlockholmes'],
      ['tatsavit', 'taittiriya'],
    ]) {
      const bad = await request(app).post('/api/auth/login').send({ username, password });
      expect(bad.status).toBe(401);
    }

    // Env-seeded user & admin must authenticate
    const userLogin = await request(app)
      .post('/api/auth/login')
      .send({ username: 'mr_user', password: 'pw-user' });
    expect(userLogin.status).toBe(200);
    expect(userLogin.body.user).toEqual({ username: 'mr_user', role: 'user' });

    const adminLogin = await request(app)
      .post('/api/auth/login')
      .send({ username: 'mr_admin', password: 'pw-admin' });
    expect(adminLogin.status).toBe(200);
    expect(adminLogin.body.user).toEqual({ username: 'mr_admin', role: 'admin' });

    // Mind Reader profile recognizes valid centralized JWT and rejects wrong-secret JWT
    const profileOk = await request(app)
      .get('/api/mindreader/profile')
      .set('Authorization', `Bearer ${userLogin.body.token}`);
    expect(profileOk.status).toBe(200);
    expect(profileOk.body.authenticated).toBe(true);
    expect(profileOk.body.username).toBe('mr_user');

    const forgedToken = jwt.sign(
      { sub: 'mr_user', username: 'mr_user', role: 'user' },
      'tenali-dev-secret-change-me'
    );
    const profileForged = await request(app)
      .get('/api/mindreader/profile')
      .set('Authorization', `Bearer ${forgedToken}`);
    expect(profileForged.status).toBe(200);
    expect(profileForged.body.authenticated).toBe(false);
  });
});
