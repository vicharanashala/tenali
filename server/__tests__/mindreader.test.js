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
