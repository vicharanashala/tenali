'use strict';

// Regression & security tests for Read Tenali's Mind API routes:
//   - POST /api/mindreader/start   (no conceptId leak, locked world, worldId-scoped level unlock)
//   - GET  /api/mindreader/worlds  (unlocked reflects user XP)
//   - POST /api/mindreader/end     (repeated self-reported wins do not inflate MRR)
//   - POST /api/mindreader/equip   (400 unknown skin, 403 locked skin, 200 unlocked skin)

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret-not-the-default-0123456789abcdef';
process.env.MONGO_URI = 'mongodb://127.0.0.1:1/none';

const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const request = require('supertest');

const auth = require('../auth');
const app = require('../index');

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

describe('POST /api/mindreader/submit-guess (XP flow)', () => {
  it('awards and persists XP for authenticated first-time wins and applies 30% base XP on replays', async () => {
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
    expect(win1.body.reward.authenticated).toBe(true);
    // 100 base + 30 no-hint bonus = 130 XP -> 400 + 130 = 530 XP (unlocks arithmetic_kingdom at 500 XP)
    expect(win1.body.xpEarned).toBe(130);
    expect(win1.body.reward.xp).toBe(530);
    expect(win1.body.reward.xpBreakdown.isReplay).toBe(false);
    expect(user.save).toHaveBeenCalledTimes(1);
    expect(user.worldProgress.some(wp => wp.worldId === 'arithmetic_kingdom' && wp.unlocked)).toBe(true);

    // Replay of same level with a fresh concept selection awards 30% base XP (30) + no-hint (30) + streak bonus (20) = 80 XP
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
    expect(win2.body.reward.xpBreakdown.baseXp).toBe(30);
    expect(win2.body.reward.xp).toBe(610); // 530 + 30 base + 30 no-hint + 20 streak
    expect(replayUser.save).toHaveBeenCalledTimes(1);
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
