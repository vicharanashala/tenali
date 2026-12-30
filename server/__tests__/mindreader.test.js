'use strict';

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
// Preload iconv-lite encoding tables before file descriptors peak on Windows.
require('iconv-lite/encodings');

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
    it('returns only number_kingdom unlocked at 0 XP for authenticated fresh users and keeps subsequent kingdoms/levels locked', async () => {
      const user = makeFakeUser({ xp: 0, levelProgress: [] });
      vi.spyOn(auth.User, 'findById').mockResolvedValue(user);
      const token = makeToken(user._id, user.username);

      const res = await request(app)
        .get('/api/mindreader/worlds')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.xp).toBe(0);
      expect(Array.isArray(res.body.worlds)).toBe(true);

      const unlockedById = Object.fromEntries(res.body.worlds.map(w => [w.worldId, w.unlocked]));
      expect(unlockedById.number_kingdom).toBe(true);
      expect(unlockedById.arithmetic_kingdom).toBe(false);
      expect(unlockedById.geometry_kingdom).toBe(false);
      expect(unlockedById.algebra_kingdom).toBe(false);
      expect(unlockedById.advanced_mathematics).toBe(false);
      expect(unlockedById.coordinate_calculus).toBe(false);
      expect(unlockedById.data_logic).toBe(false);

      // Only number_kingdom Level 1 is playable at 0 XP
      const startL1 = await request(app)
        .post('/api/mindreader/start')
        .set('Authorization', `Bearer ${token}`)
        .send({ worldId: 'number_kingdom', levelNum: 1 });
      expect(startL1.status).toBe(200);

      const startL2 = await request(app)
        .post('/api/mindreader/start')
        .set('Authorization', `Bearer ${token}`)
        .send({ worldId: 'number_kingdom', levelNum: 2 });
      expect(startL2.status).toBe(403);
      expect(startL2.body.error).toMatch(/Previous level not completed/i);

      const startArith = await request(app)
        .post('/api/mindreader/start')
        .set('Authorization', `Bearer ${token}`)
        .send({ worldId: 'arithmetic_kingdom', levelNum: 1 });
      expect(startArith.status).toBe(403);
    });

    it('starts unauthenticated guests fresh at 0 XP with empty levelProgress and only number_kingdom unlocked', async () => {
      const res = await request(app).get('/api/mindreader/worlds');

      expect(res.status).toBe(200);
      expect(res.body.xp).toBe(0);
      expect(res.body.levelProgress).toEqual({});

      const unlockedById = Object.fromEntries(res.body.worlds.map(w => [w.worldId, w.unlocked]));
      expect(unlockedById.number_kingdom).toBe(true);
      expect(unlockedById.arithmetic_kingdom).toBe(false);
      expect(unlockedById.geometry_kingdom).toBe(false);
      expect(unlockedById.algebra_kingdom).toBe(false);
      expect(unlockedById.advanced_mathematics).toBe(false);
      expect(unlockedById.coordinate_calculus).toBe(false);
      expect(unlockedById.data_logic).toBe(false);
    });

    it('unlocks all kingdoms up to Advanced Mathematics at 2020 XP and keeps Coordinate & Calculus locked', async () => {
      const user = makeFakeUser({ xp: 2020 });
      vi.spyOn(auth.User, 'findById').mockResolvedValue(user);
      const token = makeToken(user._id, user.username);

      const res = await request(app)
        .get('/api/mindreader/worlds')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.xp).toBe(2020);

      const unlockedById = Object.fromEntries(res.body.worlds.map(w => [w.worldId, w.unlocked]));
      expect(unlockedById.number_kingdom).toBe(true);        // 0 XP
      expect(unlockedById.arithmetic_kingdom).toBe(true);    // 500 XP
      expect(unlockedById.geometry_kingdom).toBe(true);      // 1000 XP
      expect(unlockedById.algebra_kingdom).toBe(true);       // 1500 XP
      expect(unlockedById.advanced_mathematics).toBe(true);  // 2000 XP
      expect(unlockedById.coordinate_calculus).toBe(false);  // 2500 XP
      expect(unlockedById.data_logic).toBe(false);           // 3000 XP

      // Starting level 1 in an unlocked kingdom succeeds
      const startArith = await request(app)
        .post('/api/mindreader/start')
        .set('Authorization', `Bearer ${token}`)
        .send({ worldId: 'arithmetic_kingdom', levelNum: 1 });
      expect(startArith.status).toBe(200);

      const startAdv = await request(app)
        .post('/api/mindreader/start')
        .set('Authorization', `Bearer ${token}`)
        .send({ worldId: 'advanced_mathematics', levelNum: 1 });
      expect(startAdv.status).toBe(200);

      // Starting level 1 in a locked kingdom at 2500 XP is rejected
      const startCalc = await request(app)
        .post('/api/mindreader/start')
        .set('Authorization', `Bearer ${token}`)
        .send({ worldId: 'coordinate_calculus', levelNum: 1 });
      expect(startCalc.status).toBe(403);
      expect(startCalc.body.error).toMatch(/World locked\. Requires 2500 XP\./i);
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

  it('allows unauthenticated guest requests to start level 1 without triggering the DB XP lock', async () => {
    const arithRes = await request(app)
      .post('/api/mindreader/start')
      .send({ worldId: 'arithmetic_kingdom', levelNum: 1 });
    expect(arithRes.status).toBe(200);
    expect(arithRes.body).toHaveProperty('gameId');
    expect(arithRes.body).toHaveProperty('clue');
    expect(arithRes.body.worldId).toBe('arithmetic_kingdom');

    const advRes = await request(app)
      .post('/api/mindreader/start')
      .send({ worldId: 'advanced_mathematics', levelNum: 1 });
    expect(advRes.status).toBe(200);
    expect(advRes.body).toHaveProperty('gameId');
    expect(advRes.body.worldId).toBe('advanced_mathematics');
  });
  describe('POST /api/mindreader/submit-guess (XP flow)', () => {
    it('awards and persists XP for authenticated first-time wins and strictly 0 XP on replays', async () => {
      const user = makeFakeUser({
        username: 'mr_xp_flow_user',
        xp: 400,
        guessMindWinStreak: 0,
        levelProgress: [],
      });
      vi.spyOn(auth.User, 'findById').mockResolvedValue(user);
      vi.spyOn(auth.MindReaderAnalytic, 'create').mockResolvedValue({});
      const token = makeToken(user._id, user.username);

      // First clear of number_kingdom level 1 (secret concept is "Whole Numbers" on fresh tracker)
      const start1 = await request(app)
        .post('/api/mindreader/start')
        .set('Authorization', `Bearer ${token}`)
        .send({ worldId: 'number_kingdom', levelNum: 1 });
      expect(start1.status).toBe(200);

      const win1 = await request(app)
        .post('/api/mindreader/submit-guess')
        .set('Authorization', `Bearer ${token}`)
        .send({
          gameId: start1.body.gameId,
          guess: 'Whole Numbers',
          roundSelections: { 0: ['Whole Numbers'], 1: ['Whole Numbers'], 2: ['Whole Numbers'], 3: ['Whole Numbers'], 4: ['Whole Numbers'] },
        });

      expect(win1.status).toBe(200);
      expect(win1.body.correct).toBe(true);
      expect(win1.body.starsEarned).toBe(3);
      expect(win1.body.reward.authenticated).toBe(true);
      // 100 base + 30 no-hint bonus = 130 XP -> 400 + 130 = 530 XP (unlocks arithmetic_kingdom at 500 XP)
      expect(win1.body.xpEarned).toBe(130);
      expect(win1.body.reward.xp).toBe(530);
      expect(win1.body.reward.xpBreakdown.isReplay).toBe(false);
      expect(user.save).toHaveBeenCalledTimes(1);
      expect(user.worldProgress.some(wp => wp.worldId === 'arithmetic_kingdom' && wp.unlocked)).toBe(true);

      // Replay of same previously beaten level must award strictly 0 XP
      const replayUser = makeFakeUser({
        username: 'mr_xp_replay_user',
        xp: 530,
        guessMindWinStreak: 1,
        levelProgress: [{ worldId: 'number_kingdom', levelNum: 1, conceptId: 'whole_numbers', starsEarned: 3 }],
      });
      vi.spyOn(auth.User, 'findById').mockResolvedValue(replayUser);
      const replayToken = makeToken(replayUser._id, replayUser.username);

      const start2 = await request(app)
        .post('/api/mindreader/start')
        .set('Authorization', `Bearer ${replayToken}`)
        .send({ worldId: 'number_kingdom', levelNum: 1 });
      expect(start2.status).toBe(200);

      const win2 = await request(app)
        .post('/api/mindreader/submit-guess')
        .set('Authorization', `Bearer ${replayToken}`)
        .send({
          gameId: start2.body.gameId,
          guess: 'Whole Numbers',
          roundSelections: {},
        });

      expect(win2.status).toBe(200);
      expect(win2.body.correct).toBe(true);
      expect(win2.body.reward.xpBreakdown.isReplay).toBe(true);
      expect(win2.body.reward.xpBreakdown.baseXp).toBe(0);
      expect(win2.body.xpEarned).toBe(0);
      expect(win2.body.reward.xp).toBe(530);
      expect(replayUser.save).toHaveBeenCalledTimes(1);
    });

    it('keeps user.xp identical when the same authenticated user beats Level 1 twice in a row via the real route', async () => {
      const user = makeFakeUser({
        username: 'mr_two_run_replay_user',
        xp: 0,
        guessMindWinStreak: 0,
        levelProgress: [],
      });
      vi.spyOn(auth.User, 'findById').mockResolvedValue(user);
      vi.spyOn(auth.MindReaderAnalytic, 'create').mockResolvedValue({});
      const token = makeToken(user._id, user.username);

      // Run 1: fresh Level 1 clear (concept pool starts at "Whole Numbers")
      const start1 = await request(app)
        .post('/api/mindreader/start')
        .set('Authorization', `Bearer ${token}`)
        .send({ worldId: 'number_kingdom', levelNum: 1 });
      expect(start1.status).toBe(200);

      const win1 = await request(app)
        .post('/api/mindreader/submit-guess')
        .set('Authorization', `Bearer ${token}`)
        .send({ gameId: start1.body.gameId, guess: 'Whole Numbers' });
      expect(win1.status).toBe(200);
      expect(win1.body.correct).toBe(true);
      expect(win1.body.xpEarned).toBe(130);
      const xpAfterFirstWin = user.xp;
      expect(xpAfterFirstWin).toBe(130);
      expect(user.levelProgress).toHaveLength(1);
      expect(user.levelProgress[0]).toMatchObject({
        worldId: 'number_kingdom',
        levelNum: 1,
        starsEarned: 3,
      });

      // Run 2: replay Level 1 as the exact same user (concept pool advances to "Integer")
      const start2 = await request(app)
        .post('/api/mindreader/start')
        .set('Authorization', `Bearer ${token}`)
        .send({ worldId: 'number_kingdom', levelNum: 1 });
      expect(start2.status).toBe(200);

      const win2 = await request(app)
        .post('/api/mindreader/submit-guess')
        .set('Authorization', `Bearer ${token}`)
        .send({ gameId: start2.body.gameId, guess: 'Integers' });
      expect(win2.status).toBe(200);
      expect(win2.body.correct).toBe(true);
      expect(win2.body.reward.xpBreakdown.isReplay).toBe(true);
      expect(win2.body.xpEarned).toBe(0);
      expect(user.xp).toBe(xpAfterFirstWin);
    });

    it('calculates stars strictly from server session state when roundSelections is omitted (0 hints=3, 1 hint=2, 2 hints=1)', async () => {
      vi.spyOn(auth.MindReaderAnalytic, 'create').mockResolvedValue({});

      // Case A: 0 hints, 0 wrong guesses, no roundSelections -> 3 stars
      const userA = makeFakeUser({ username: 'mr_stars_0hint', xp: 0, levelProgress: [] });
      vi.spyOn(auth.User, 'findById').mockResolvedValueOnce(userA).mockResolvedValueOnce(userA);
      const tokenA = makeToken(userA._id, userA.username);
      const startA = await request(app)
        .post('/api/mindreader/start')
        .set('Authorization', `Bearer ${tokenA}`)
        .send({ worldId: 'number_kingdom', levelNum: 1 });
      const winA = await request(app)
        .post('/api/mindreader/submit-guess')
        .set('Authorization', `Bearer ${tokenA}`)
        .send({ gameId: startA.body.gameId, guess: 'Whole Numbers' });
      expect(winA.status).toBe(200);
      expect(winA.body.correct).toBe(true);
      expect(winA.body.starsEarned).toBe(3);

      // Case B: 1 hint used, no roundSelections -> 2 stars (NOT 3)
      const userB = makeFakeUser({ username: 'mr_stars_1hint', xp: 0, levelProgress: [] });
      vi.spyOn(auth.User, 'findById').mockResolvedValueOnce(userB).mockResolvedValueOnce(userB);
      const tokenB = makeToken(userB._id, userB.username);
      const startB = await request(app)
        .post('/api/mindreader/start')
        .set('Authorization', `Bearer ${tokenB}`)
        .send({ worldId: 'number_kingdom', levelNum: 1 });
      await request(app).post('/api/mindreader/use-hint').send({ gameId: startB.body.gameId });
      const winB = await request(app)
        .post('/api/mindreader/submit-guess')
        .set('Authorization', `Bearer ${tokenB}`)
        .send({ gameId: startB.body.gameId, guess: 'Whole Numbers' });
      expect(winB.status).toBe(200);
      expect(winB.body.correct).toBe(true);
      expect(winB.body.starsEarned).toBe(2);

      // Case C: 2 hints used, no roundSelections -> 1 star (NOT 3)
      const userC = makeFakeUser({ username: 'mr_stars_2hint', xp: 0, levelProgress: [] });
      vi.spyOn(auth.User, 'findById').mockResolvedValueOnce(userC).mockResolvedValueOnce(userC);
      const tokenC = makeToken(userC._id, userC.username);
      const startC = await request(app)
        .post('/api/mindreader/start')
        .set('Authorization', `Bearer ${tokenC}`)
        .send({ worldId: 'number_kingdom', levelNum: 1 });
      await request(app).post('/api/mindreader/use-hint').send({ gameId: startC.body.gameId });
      await request(app).post('/api/mindreader/use-hint').send({ gameId: startC.body.gameId });
      const winC = await request(app)
        .post('/api/mindreader/submit-guess')
        .set('Authorization', `Bearer ${tokenC}`)
        .send({ gameId: startC.body.gameId, guess: 'Whole Numbers' });
      expect(winC.status).toBe(200);
      expect(winC.body.correct).toBe(true);
      expect(winC.body.starsEarned).toBe(1);
    });

    it('rejects concurrent duplicate submit-guess requests with 409 Conflict and releases lock on wrong guess', async () => {
      const user = makeFakeUser({
        username: 'mr_race_lock_user',
        xp: 0,
        guessMindWinStreak: 0,
        levelProgress: [],
      });
      const findSpy = vi.spyOn(auth.User, 'findById').mockResolvedValue(user);
      vi.spyOn(auth.MindReaderAnalytic, 'create').mockResolvedValue({});
      const token = makeToken(user._id, user.username);

      const startRes = await request(app)
        .post('/api/mindreader/start')
        .set('Authorization', `Bearer ${token}`)
        .send({ worldId: 'number_kingdom', levelNum: 1 });
      expect(startRes.status).toBe(200);
      const gameId = startRes.body.gameId;

      // Gate only the first submit-guess findById call so the concurrent request hits isScoring === true
      let releaseLookup;
      const lookupGate = new Promise(resolve => { releaseLookup = resolve; });
      findSpy.mockImplementationOnce(async () => {
        await lookupGate;
        return user;
      });

      // Fire first wrong guess immediately (supertest starts the HTTP call when .then is invoked)
      const firstPromise = new Promise((resolve, reject) => {
        request(app)
          .post('/api/mindreader/submit-guess')
          .set('Authorization', `Bearer ${token}`)
          .send({ gameId, guess: 'Wrong Answer' })
          .end((err, res) => (err ? reject(err) : resolve(res)));
      });

      // Give event loop a tick so first request acquires isScoring lock and awaits findById
      await new Promise(resolve => setTimeout(resolve, 25));

      // Concurrent second request must get 409 Conflict
      const concurrentRes = await request(app)
        .post('/api/mindreader/submit-guess')
        .set('Authorization', `Bearer ${token}`)
        .send({ gameId, guess: 'Whole Numbers' });
      expect(concurrentRes.status).toBe(409);

      // Release first request (wrong guess with clues remaining -> lock must be released)
      releaseLookup();
      const firstRes = await firstPromise;
      expect(firstRes.status).toBe(200);
      expect(firstRes.body.correct).toBe(false);
      expect(firstRes.body.cluesRemaining).toBe(true);

      // Subsequent winning guess succeeds and gets fewer than 3 stars due to the prior wrong guess
      const followUpRes = await request(app)
        .post('/api/mindreader/submit-guess')
        .set('Authorization', `Bearer ${token}`)
        .send({
          gameId,
          guess: 'Whole Numbers',
          // Even forged roundSelections with all 5 rounds must NOT grant 3 stars
          roundSelections: { 0: ['Whole Numbers'], 1: ['Whole Numbers'], 2: ['Whole Numbers'], 3: ['Whole Numbers'], 4: ['Whole Numbers'] },
        });
      expect(followUpRes.status).toBe(200);
      expect(followUpRes.body.correct).toBe(true);
      expect(followUpRes.body.starsEarned).toBe(2);
    });

    it('awards XP only once when 3 simultaneous correct guesses fire via Promise.all and rejects duplicates with 409', async () => {
      const user = makeFakeUser({
        username: 'mr_promise_all_user',
        xp: 0,
        guessMindWinStreak: 0,
        levelProgress: [],
      });
      const findSpy = vi.spyOn(auth.User, 'findById').mockResolvedValue(user);
      vi.spyOn(auth.MindReaderAnalytic, 'create').mockResolvedValue({});
      const token = makeToken(user._id, user.username);

      const startRes = await request(app)
        .post('/api/mindreader/start')
        .set('Authorization', `Bearer ${token}`)
        .send({ worldId: 'number_kingdom', levelNum: 1 });
      expect(startRes.status).toBe(200);
      const gameId = startRes.body.gameId;

      // Delay DB lookup on the winning request so all 3 requests overlap in flight
      findSpy.mockImplementation(async () => {
        await new Promise(resolve => setTimeout(resolve, 40));
        return user;
      });

      const sendGuess = () =>
        request(app)
          .post('/api/mindreader/submit-guess')
          .set('Authorization', `Bearer ${token}`)
          .send({ gameId, guess: 'Whole Numbers' });

      const results = await Promise.all([sendGuess(), sendGuess(), sendGuess()]);
      const okResults = results.filter(r => r.status === 200);
      const conflictResults = results.filter(r => r.status === 409);

      expect(okResults).toHaveLength(1);
      expect(conflictResults).toHaveLength(2);
      expect(okResults[0].body.correct).toBe(true);
      expect(okResults[0].body.xpEarned).toBe(130);
      expect(user.xp).toBe(130);
      expect(user.save).toHaveBeenCalledTimes(1);
    });

    it('returns xpEarned with reward.authenticated: false for guest wins', async () => {
      vi.spyOn(auth.MindReaderAnalytic, 'create').mockResolvedValue({});
      const startRes = await request(app)
        .post('/api/mindreader/start')
        .send({ worldId: 'number_kingdom', levelNum: 1 });
      expect(startRes.status).toBe(200);

      // First guest start on number_kingdom level 1 picks "Whole Numbers"
      const guessRes = await request(app)
        .post('/api/mindreader/submit-guess')
        .send({ gameId: startRes.body.gameId, guess: 'Whole Numbers', roundSelections: {} });

      expect(guessRes.status).toBe(200);
      expect(guessRes.body.correct).toBe(true);
      expect(guessRes.body.reward.authenticated).toBe(false);
      expect(guessRes.body.reward.xp).toBe(0);
      expect(guessRes.body.xpEarned).toBe(130);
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

describe('Guess Mind answer leakage and attempt-limit regressions', () => {
  let origReadyStateDesc;

  beforeEach(() => {
    origReadyStateDesc = Object.getOwnPropertyDescriptor(mongoose.connection, 'readyState');
    Object.defineProperty(mongoose.connection, 'readyState', {
      configurable: true,
      get: () => 1,
    });
    vi.spyOn(auth.MindReaderAnalytic, 'create').mockResolvedValue({});
  });

  afterEach(() => {
    vi.restoreAllMocks();
    if (origReadyStateDesc) {
      Object.defineProperty(mongoose.connection, 'readyState', origReadyStateDesc);
    } else {
      delete mongoose.connection.readyState;
    }
  });

  async function startFreshLevel1(username, overrides = {}) {
    const user = makeFakeUser({ username, xp: 0, ...overrides });
    vi.spyOn(auth.User, 'findById').mockResolvedValue(user);
    const token = makeToken(user._id, user.username);
    const startRes = await request(app)
      .post('/api/mindreader/start')
      .set('Authorization', `Bearer ${token}`)
      .send({ worldId: 'number_kingdom', levelNum: 1 });
    expect(startRes.status).toBe(200);
    expect(startRes.body.attemptsRemaining).toBe(3);
    expect(startRes.body.maxAttempts).toBe(3);
    return { user, token, gameId: startRes.body.gameId, startRes };
  }

  it('does NOT return educationalInfo or leak the secret concept on an active incorrect guess', async () => {
    const { token, gameId } = await startFreshLevel1('mr_leak_active');

    // Fresh user starts level 1 with secret concept "Whole Numbers" (definition mentions "non-negative numbers")
    const wrong = await request(app)
      .post('/api/mindreader/submit-guess')
      .set('Authorization', `Bearer ${token}`)
      .send({ gameId, guess: 'Integers' });

    expect(wrong.status).toBe(200);
    expect(wrong.body.correct).toBe(false);
    expect(wrong.body.gameOver).toBe(false);
    expect(wrong.body.actualConcept).toBeNull();
    expect(wrong.body.cluesRemaining).toBe(true);
    expect(wrong.body.attemptsRemaining).toBe(2);
    expect(wrong.body).not.toHaveProperty('educationalInfo');

    const serialized = JSON.stringify(wrong.body).toLowerCase();
    expect(serialized).not.toContain('whole numbers');
    expect(serialized).not.toContain('non-negative');
  });

  it('returns educationalInfo on a correct guess and rejects subsequent guesses after game completion', async () => {
    const { user, token, gameId } = await startFreshLevel1('mr_leak_win');

    const win = await request(app)
      .post('/api/mindreader/submit-guess')
      .set('Authorization', `Bearer ${token}`)
      .send({
        gameId,
        guess: 'Whole Numbers',
        roundSelections: { 0: ['Whole Numbers'], 1: ['Whole Numbers'], 2: ['Whole Numbers'], 3: ['Whole Numbers'], 4: ['Whole Numbers'] },
      });

    expect(win.status).toBe(200);
    expect(win.body.correct).toBe(true);
    expect(win.body.gameOver).toBe(true);
    expect(win.body.actualConcept).toBe('Whole Numbers');
    expect(win.body.educationalInfo).toBeTruthy();
    expect(win.body.educationalInfo.definition).toMatch(/non-negative/i);
    expect(win.body.starsEarned).toBe(3);
    expect(win.body.xpEarned).toBe(130);
    expect(user.xp).toBe(130);

    // Re-submitting after completion must be rejected and award nothing
    const replayGuess = await request(app)
      .post('/api/mindreader/submit-guess')
      .set('Authorization', `Bearer ${token}`)
      .send({ gameId, guess: 'Whole Numbers' });
    expect(replayGuess.status).toBe(404);
    expect(user.xp).toBe(130);
  });

  it('decrements remaining attempts on each wrong guess, ends the game at 0 attempts, and rejects a 4th guess', async () => {
    const { user, token, gameId } = await startFreshLevel1('mr_exhaust_attempts', { guessMindWinStreak: 3 });

    // Attempt 1 wrong -> 2 left, active, no educationalInfo
    const g1 = await request(app)
      .post('/api/mindreader/submit-guess')
      .set('Authorization', `Bearer ${token}`)
      .send({ gameId, guess: 'Integers' });
    expect(g1.status).toBe(200);
    expect(g1.body.correct).toBe(false);
    expect(g1.body.gameOver).toBe(false);
    expect(g1.body.attemptsRemaining).toBe(2);
    expect(g1.body.incorrectAttempts).toBe(1);
    expect(g1.body).not.toHaveProperty('educationalInfo');

    // Attempt 2 wrong -> 1 left, active, no educationalInfo
    const g2 = await request(app)
      .post('/api/mindreader/submit-guess')
      .set('Authorization', `Bearer ${token}`)
      .send({ gameId, guess: 'Fractions' });
    expect(g2.status).toBe(200);
    expect(g2.body.correct).toBe(false);
    expect(g2.body.gameOver).toBe(false);
    expect(g2.body.attemptsRemaining).toBe(1);
    expect(g2.body.incorrectAttempts).toBe(2);
    expect(g2.body).not.toHaveProperty('educationalInfo');

    // Attempt 3 wrong -> attempts exhausted, game over, session removed, educationalInfo revealed
    const g3 = await request(app)
      .post('/api/mindreader/submit-guess')
      .set('Authorization', `Bearer ${token}`)
      .send({ gameId, guess: 'Decimal Numbers' });
    expect(g3.status).toBe(200);
    expect(g3.body.correct).toBe(false);
    expect(g3.body.gameOver).toBe(true);
    expect(g3.body.cluesRemaining).toBe(false);
    expect(g3.body.attemptsRemaining).toBe(0);
    expect(g3.body.incorrectAttempts).toBe(3);
    expect(g3.body.starsEarned).toBe(0);
    expect(g3.body.xpEarned).toBe(0);
    expect(g3.body.actualConcept).toBeNull();
    expect(g3.body.educationalInfo).toBeTruthy();
    expect(user.xp).toBe(0);
    expect(user.guessMindWinStreak).toBe(0);
    expect(user.levelProgress.length).toBe(0);

    // Attempt 4 (the only remaining option, "Whole Numbers") must be rejected
    const g4 = await request(app)
      .post('/api/mindreader/submit-guess')
      .set('Authorization', `Bearer ${token}`)
      .send({ gameId, guess: 'Whole Numbers' });
    expect(g4.status).toBe(404);
    expect(user.xp).toBe(0);
  });

  it('ends the game on a wrong final guess at clue 5 (clueIndex 4) and rejects further guesses', async () => {
    const { user, token, gameId } = await startFreshLevel1('mr_final_clue_loss', { guessMindWinStreak: 2 });

    for (let i = 0; i < 4; i++) {
      const next = await request(app).post('/api/mindreader/next-clue').send({ gameId });
      expect(next.status).toBe(200);
    }

    const finalWrong = await request(app)
      .post('/api/mindreader/submit-guess')
      .set('Authorization', `Bearer ${token}`)
      .send({ gameId, guess: 'Integers' });
    expect(finalWrong.status).toBe(200);
    expect(finalWrong.body.correct).toBe(false);
    expect(finalWrong.body.gameOver).toBe(true);
    expect(finalWrong.body.cluesRemaining).toBe(false);
    expect(finalWrong.body.attemptsRemaining).toBe(0);
    expect(finalWrong.body.educationalInfo).toBeTruthy();
    expect(user.xp).toBe(0);
    expect(user.guessMindWinStreak).toBe(0);

    const afterLoss = await request(app)
      .post('/api/mindreader/submit-guess')
      .set('Authorization', `Bearer ${token}`)
      .send({ gameId, guess: 'Whole Numbers' });
    expect(afterLoss.status).toBe(404);
  });

  it('scales down stars and XP when a player wins after incorrect guesses', async () => {
    const fullSelections = {
      0: ['Whole Numbers'],
      1: ['Whole Numbers'],
      2: ['Whole Numbers'],
      3: ['Whole Numbers'],
      4: ['Whole Numbers'],
    };

    // 1 wrong guess before winning -> capped at 2 stars and 70% XP (91 XP instead of 130 XP)
    const runOneWrong = await startFreshLevel1('mr_score_1wrong');
    await request(app)
      .post('/api/mindreader/submit-guess')
      .set('Authorization', `Bearer ${runOneWrong.token}`)
      .send({ gameId: runOneWrong.gameId, guess: 'Integers' });

    const winOneWrong = await request(app)
      .post('/api/mindreader/submit-guess')
      .set('Authorization', `Bearer ${runOneWrong.token}`)
      .send({ gameId: runOneWrong.gameId, guess: 'Whole Numbers', roundSelections: fullSelections });

    expect(winOneWrong.status).toBe(200);
    expect(winOneWrong.body.correct).toBe(true);
    expect(winOneWrong.body.starsEarned).toBe(2);
    expect(winOneWrong.body.xpEarned).toBe(91);
    expect(winOneWrong.body.reward.xpBreakdown.isReplay).toBe(false);
    expect(winOneWrong.body.reward.xpBreakdown.incorrectAttempts).toBe(1);
    expect(runOneWrong.user.xp).toBe(91);

    // 2 wrong guesses before winning -> capped at 1 star and 40% XP (52 XP)
    const runTwoWrong = await startFreshLevel1('mr_score_2wrong');
    await request(app)
      .post('/api/mindreader/submit-guess')
      .set('Authorization', `Bearer ${runTwoWrong.token}`)
      .send({ gameId: runTwoWrong.gameId, guess: 'Integers' });
    await request(app)
      .post('/api/mindreader/submit-guess')
      .set('Authorization', `Bearer ${runTwoWrong.token}`)
      .send({ gameId: runTwoWrong.gameId, guess: 'Fractions' });

    const winTwoWrong = await request(app)
      .post('/api/mindreader/submit-guess')
      .set('Authorization', `Bearer ${runTwoWrong.token}`)
      .send({ gameId: runTwoWrong.gameId, guess: 'Whole Numbers', roundSelections: fullSelections });

    expect(winTwoWrong.status).toBe(200);
    expect(winTwoWrong.body.correct).toBe(true);
    expect(winTwoWrong.body.starsEarned).toBe(1);
    expect(winTwoWrong.body.xpEarned).toBe(52);
    expect(winTwoWrong.body.reward.xpBreakdown.isReplay).toBe(false);
    expect(winTwoWrong.body.reward.xpBreakdown.incorrectAttempts).toBe(2);
    expect(runTwoWrong.user.xp).toBe(52);
  });

  it('prevents concurrent duplicate submissions from awarding stars or XP more than once', async () => {
    const { user, token, gameId } = await startFreshLevel1('mr_dup_concurrent');

    // Hold getOptionalUser across one tick so two concurrent requests overlap on awaits
    vi.spyOn(auth.User, 'findById').mockImplementation(async () => {
      await new Promise((r) => setTimeout(r, 30));
      return user;
    });

    const [r1, r2] = await Promise.all([
      request(app)
        .post('/api/mindreader/submit-guess')
        .set('Authorization', `Bearer ${token}`)
        .send({ gameId, guess: 'Whole Numbers' }),
      request(app)
        .post('/api/mindreader/submit-guess')
        .set('Authorization', `Bearer ${token}`)
        .send({ gameId, guess: 'Whole Numbers' }),
    ]);

    const statuses = [r1.status, r2.status].sort();
    expect(statuses).toEqual([200, 409]);
    expect(user.xp).toBe(130);
    expect(user.save).toHaveBeenCalledTimes(1);

    // Follow-up request after game completion is rejected with 404 and awards nothing
    const afterDone = await request(app)
      .post('/api/mindreader/submit-guess')
      .set('Authorization', `Bearer ${token}`)
      .send({ gameId, guess: 'Whole Numbers' });
    expect(afterDone.status).toBe(404);
    expect(user.xp).toBe(130);
  });
});
