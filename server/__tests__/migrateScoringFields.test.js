'use strict';
// Unit and MongoDB integration tests for server/scripts/migrateScoringFields.js (#89).
// Uses a temporary local scratch database that is dropped in afterAll().

const TEST_DB = 'mongodb://127.0.0.1:27017/tenali_scoring_migration_test';

process.env.MONGO_URI = TEST_DB;

const mongoose = require('mongoose');
const auth = require('../auth');
const studentState = require('../lil/studentState');
const {
  planUserMigration,
  planUserStatsMigration,
  runMigration,
  parseCliArgs,
} = require('../scripts/migrateScoringFields');

const silentLogger = { log: () => {} };

beforeAll(async () => {
  await auth.connectMongo(TEST_DB);
});

afterAll(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});

beforeEach(async () => {
  const db = mongoose.connection.db;
  await db.collection('users').deleteMany({});
  await db.collection('userstats').deleteMany({});
});

describe('parseCliArgs', () => {
  test('defaults to dry-run', () => {
    const opts = parseCliArgs([]);
    expect(opts.dryRun).toBe(true);
    expect(opts.apply).toBe(false);
  });

  test('enables apply only when --apply is passed', () => {
    const opts = parseCliArgs(['--uri', 'mongodb://127.0.0.1:27017/example', '--apply']);
    expect(opts.dryRun).toBe(false);
    expect(opts.apply).toBe(true);
    expect(opts.uri).toBe('mongodb://127.0.0.1:27017/example');
  });
});

describe('planUserMigration', () => {
  test('copies legacy values (including 0) when canonical fields are missing', () => {
    const plan = planUserMigration({ coinBalance: 0, xpScore: 320, totalSolved: 7 });
    expect(plan.conflicts).toEqual([]);
    expect(plan.update).toEqual({
      $set: { coins: 0, xp: 320 },
      $unset: { coinBalance: '', xpScore: '' },
    });
  });

  test('flags zero canonical with nonzero legacy instead of silently restoring legacy balance', () => {
    const plan = planUserMigration({ coins: 0, coinBalance: 500, xp: 0, xpScore: 420 });
    expect(plan.hasChanges).toBe(false);
    expect(plan.conflicts).toEqual([
      {
        field: 'coinBalance',
        canonicalField: 'coins',
        reason: 'canonical_zero_with_nonzero_legacy',
        canonicalValue: 0,
        legacyValue: 500,
      },
      {
        field: 'xpScore',
        canonicalField: 'xp',
        reason: 'canonical_zero_with_nonzero_legacy',
        canonicalValue: 0,
        legacyValue: 420,
      },
    ]);
  });

  test('keeps nonzero canonical when legacy is 0 and unsets legacy', () => {
    const plan = planUserMigration({ coins: 500, coinBalance: 0, xp: 800, xpScore: 0 });
    expect(plan.conflicts).toEqual([]);
    expect(plan.update).toEqual({
      $unset: { coinBalance: '', xpScore: '' },
    });
  });

  test('unsets legacy when canonical and legacy match', () => {
    const plan = planUserMigration({ coins: 500, coinBalance: 500, xp: 500, xpScore: 500 });
    expect(plan.conflicts).toEqual([]);
    expect(plan.update).toEqual({
      $unset: { coinBalance: '', xpScore: '' },
    });
  });

  test('flags conflicting nonzero values and leaves both fields untouched', () => {
    const plan = planUserMigration({ coins: 500, coinBalance: 750, xp: 600, xpScore: 400 });
    expect(plan.hasChanges).toBe(false);
    expect(plan.conflicts).toHaveLength(2);
    expect(plan.conflicts[0]).toMatchObject({
      field: 'coinBalance',
      canonicalField: 'coins',
      reason: 'conflicting_nonzero_values',
      canonicalValue: 500,
      legacyValue: 750,
    });
    expect(plan.conflicts[1]).toMatchObject({
      field: 'xpScore',
      canonicalField: 'xp',
      reason: 'conflicting_nonzero_values',
      canonicalValue: 600,
      legacyValue: 400,
    });
  });

  test('flags non-numeric legacy values without unsetting them', () => {
    const plan = planUserMigration({ coins: 500, coinBalance: 'bad' });
    expect(plan.hasChanges).toBe(false);
    expect(plan.conflicts).toHaveLength(1);
    expect(plan.conflicts[0].reason).toBe('non_numeric_legacy_value');
  });

  test('planUserStatsMigration migrates xpScore -> xp without touching coins or totalSolved', () => {
    const plan = planUserStatsMigration({ coins: 90, totalSolved: 12, xpScore: 140 });
    expect(plan.conflicts).toEqual([]);
    expect(plan.update).toEqual({
      $set: { xp: 140 },
      $unset: { xpScore: '' },
    });
  });
});

describe('runMigration (integration)', () => {
  test('dry-run makes zero modifications and reports planned changes and conflicts', async () => {
    const db = mongoose.connection.db;
    await db.collection('users').insertMany([
      { username: 'matching', passwordHash: 'x', coins: 500, coinBalance: 500, xp: 500, xpScore: 500, totalSolved: 4 },
      { username: 'zero_canon', passwordHash: 'x', coins: 0, coinBalance: 300, xp: 0, xpScore: 300, totalSolved: 2 },
      { username: 'conflict', passwordHash: 'x', coins: 500, coinBalance: 900, xp: 500, xpScore: 500, totalSolved: 1 },
    ]);

    const summary = await runMigration({ db, dryRun: true, logger: silentLogger });
    expect(summary.dryRun).toBe(true);
    expect(summary.users.scanned).toBe(3);
    expect(summary.users.wouldUpdate).toBe(2);
    expect(summary.users.updated).toBe(0);
    expect(summary.users.conflictDocs).toBe(2);

    const matching = await db.collection('users').findOne({ username: 'matching' });
    expect(matching.coinBalance).toBe(500);
    const zeroCanon = await db.collection('users').findOne({ username: 'zero_canon' });
    expect(zeroCanon.coins).toBe(0);
    expect(zeroCanon.coinBalance).toBe(300);
  });

  test('apply migrates safely, preserves zero-canonical and nonzero conflicts and totalSolved, and is idempotent', async () => {
    const db = mongoose.connection.db;
    await db.collection('users').insertMany([
      { username: 'missing_canon', passwordHash: 'x', coinBalance: 0, xpScore: 220, totalSolved: 9 },
      { username: 'zero_canon', passwordHash: 'x', coins: 0, coinBalance: 500, xp: 0, xpScore: 500, totalSolved: 3 },
      { username: 'zero_legacy', passwordHash: 'x', coins: 400, coinBalance: 0, xp: 400, xpScore: 0, totalSolved: 5 },
      { username: 'conflict', passwordHash: 'x', coins: 500, coinBalance: 900, xp: 500, xpScore: 500, totalSolved: 8 },
      { username: 'clean', passwordHash: 'x', coins: 600, xp: 600, totalSolved: 1 },
    ]);
    await db.collection('userstats').insertMany([
      { userId: new mongoose.Types.ObjectId(), coins: 100, totalSolved: 15, xpScore: 250 },
      { userId: new mongoose.Types.ObjectId(), coins: 100, totalSolved: 15, xp: 300, xpScore: 450 },
    ]);

    const first = await runMigration({ db, dryRun: false, logger: silentLogger });
    expect(first.hasConflicts).toBe(true);
    expect(first.users.updated).toBe(3);
    expect(first.users.conflictDocs).toBe(2);
    expect(first.userstats.updated).toBe(1);
    expect(first.userstats.conflictDocs).toBe(1);

    const missing = await db.collection('users').findOne({ username: 'missing_canon' });
    expect(missing.coins).toBe(0);
    expect(missing.xp).toBe(220);
    expect(missing.totalSolved).toBe(9);
    expect('coinBalance' in missing).toBe(false);
    expect('xpScore' in missing).toBe(false);

    // Zero canonical with nonzero legacy MUST remain untouched for explicit review.
    const zeroCanon = await db.collection('users').findOne({ username: 'zero_canon' });
    expect(zeroCanon.coins).toBe(0);
    expect(zeroCanon.coinBalance).toBe(500);
    expect(zeroCanon.xp).toBe(0);
    expect(zeroCanon.xpScore).toBe(500);
    expect(zeroCanon.totalSolved).toBe(3);

    const zeroLegacy = await db.collection('users').findOne({ username: 'zero_legacy' });
    expect(zeroLegacy.coins).toBe(400);
    expect(zeroLegacy.xp).toBe(400);
    expect('coinBalance' in zeroLegacy).toBe(false);
    expect('xpScore' in zeroLegacy).toBe(false);

    // Conflicting coins/coinBalance MUST remain untouched; non-conflicting xpScore IS cleaned up.
    const conflict = await db.collection('users').findOne({ username: 'conflict' });
    expect(conflict.coins).toBe(500);
    expect(conflict.coinBalance).toBe(900);
    expect(conflict.xp).toBe(500);
    expect(conflict.totalSolved).toBe(8);
    expect('xpScore' in conflict).toBe(false);

    // Second run is a no-op for clean/migrated records and still flags the unresolved conflicts.
    const second = await runMigration({ db, dryRun: false, logger: silentLogger });
    expect(second.users.updated).toBe(0);
    expect(second.users.unchanged).toBe(3);
    expect(second.users.conflictDocs).toBe(2);
    expect(second.userstats.updated).toBe(0);
    expect(second.userstats.unchanged).toBe(1);
    expect(second.userstats.conflictDocs).toBe(1);
  });

  test('verifies isolated test database name is tenali_scoring_migration_test', () => {
    expect(mongoose.connection.name).toBe('tenali_scoring_migration_test');
  });
});

describe('studentState.update canonical fields (#89)', () => {
  test('updates coins and xp without writing legacy aliases', async () => {
    const user = await auth.User.create({ username: 'state_probe', passwordHash: 'x', coins: 500 });
    const result = await studentState.update(user._id, true, 'standard');

    expect(result).toEqual({
      coinsEarned: 10,
      xpEarned: 10,
      totalCoins: 510,
      totalXP: 510,
    });

    const stored = await auth.User.collection.findOne({ _id: user._id });
    expect(stored.coins).toBe(510);
    expect(stored.xp).toBe(510);
    expect('coinBalance' in stored).toBe(false);
    expect('xpScore' in stored).toBe(false);
  });

  test('preserves existing coins<->xp mirror behavior on speed run and wrong answer', async () => {
    const user = await auth.User.create({ username: 'state_compat', passwordHash: 'x', coins: 500 });

    const speedRes = await studentState.update(user._id, true, 'speed');
    expect(speedRes).toMatchObject({ coinsEarned: 20, xpEarned: 10, totalCoins: 520, totalXP: 520 });

    const wrongRes = await studentState.update(user._id, false, 'standard');
    expect(wrongRes).toMatchObject({ coinsEarned: 0, xpEarned: 2, totalCoins: 522, totalXP: 522 });
  });
});
