'use strict';
/**
 * Safe, repeatable migration script for issue #89:
 * Consolidates duplicate legacy scoring aliases into canonical fields without
 * adding balances together or silently overwriting ambiguous historical data.
 *
 *   users collection:
 *     coinBalance -> coins   (canonical spendable/display balance)
 *     xpScore     -> xp      (canonical XP/hint balance)
 *     totalSolved is left untouched (distinct solved-question count).
 *
 *   userstats collection:
 *     xpScore     -> xp      (canonical XP field)
 *     coins and totalSolved are left untouched.
 *
 * IMPORTANT — Pre-deploy gate:
 *   Run --dry-run first. Any reported conflicts (exit code 2) MUST be reviewed
 *   and resolved explicitly BEFORE deploying the updated schema, because once
 *   coinBalance/xpScore are removed from Mongoose schemas, strict mode hides
 *   those legacy fields from application reads and writes.
 *
 * Usage (defaults to DRY-RUN unless --apply is explicitly passed):
 *   node server/scripts/migrateScoringFields.js --dry-run
 *   node server/scripts/migrateScoringFields.js --uri mongodb://127.0.0.1:27017/tenali --dry-run
 *   node server/scripts/migrateScoringFields.js --uri mongodb://127.0.0.1:27017/tenali --apply
 */

const mongoose = require('mongoose');

const USER_ALIAS_PAIRS = [
  ['coins', 'coinBalance'],
  ['xp', 'xpScore'],
];

const USER_STATS_ALIAS_PAIRS = [
  ['xp', 'xpScore'],
];

function hasOwn(obj, key) {
  return obj !== null && obj !== undefined && Object.prototype.hasOwnProperty.call(obj, key);
}

function isFiniteNumber(value) {
  return typeof value === 'number' && Number.isFinite(value);
}

/**
 * Computes a safe update plan for a single document and list of [canonical, legacy] pairs.
 * Never sums balances together and never overwrites/unsets ambiguous conflicts.
 */
function planDocumentMigration(doc, aliasPairs) {
  const $set = {};
  const $unset = {};
  const conflicts = [];

  for (const [canonical, legacy] of aliasPairs) {
    if (!hasOwn(doc, legacy)) continue;

    const legacyVal = doc[legacy];
    const hasCanonical = hasOwn(doc, canonical) && doc[canonical] !== null && doc[canonical] !== undefined;
    const canonicalVal = hasCanonical ? doc[canonical] : undefined;

    if (!isFiniteNumber(legacyVal)) {
      conflicts.push({
        field: legacy,
        canonicalField: canonical,
        reason: 'non_numeric_legacy_value',
        canonicalValue: canonicalVal,
        legacyValue: legacyVal,
      });
      continue;
    }

    if (!hasCanonical) {
      // Canonical is missing/null/undefined: preserve legacy value (including 0).
      $set[canonical] = legacyVal;
      $unset[legacy] = '';
      continue;
    }

    if (!isFiniteNumber(canonicalVal)) {
      conflicts.push({
        field: legacy,
        canonicalField: canonical,
        reason: 'non_numeric_canonical_value',
        canonicalValue: canonicalVal,
        legacyValue: legacyVal,
      });
      continue;
    }

    if (canonicalVal === legacyVal) {
      // Already identical: safe to drop legacy alias.
      $unset[legacy] = '';
    } else if (canonicalVal === 0 && legacyVal !== 0) {
      // Ambiguous: canonical 0 may represent legitimate spending while legacy is stale.
      // Do NOT silently overwrite 0 or restore the legacy balance — preserve both for review.
      conflicts.push({
        field: legacy,
        canonicalField: canonical,
        reason: 'canonical_zero_with_nonzero_legacy',
        canonicalValue: canonicalVal,
        legacyValue: legacyVal,
      });
    } else if (legacyVal === 0 && canonicalVal !== 0) {
      // Legacy holds 0 while canonical has a real balance: keep canonical, drop legacy.
      $unset[legacy] = '';
    } else {
      // Both are nonzero and unequal: ambiguous historical conflict — preserve both.
      conflicts.push({
        field: legacy,
        canonicalField: canonical,
        reason: 'conflicting_nonzero_values',
        canonicalValue: canonicalVal,
        legacyValue: legacyVal,
      });
    }
  }

  const update = {};
  if (Object.keys($set).length > 0) update.$set = $set;
  if (Object.keys($unset).length > 0) update.$unset = $unset;

  return {
    hasChanges: Object.keys(update).length > 0,
    update,
    conflicts,
  };
}

function planUserMigration(doc) {
  return planDocumentMigration(doc, USER_ALIAS_PAIRS);
}

function planUserStatsMigration(doc) {
  return planDocumentMigration(doc, USER_STATS_ALIAS_PAIRS);
}

async function migrateCollection(collection, planner, { dryRun = true, label }) {
  const stats = {
    collection: label,
    scanned: 0,
    wouldUpdate: 0,
    updated: 0,
    unchanged: 0,
    conflictDocs: 0,
    conflicts: [],
  };

  const cursor = collection.find({});
  for await (const doc of cursor) {
    stats.scanned += 1;
    const plan = planner(doc);

    if (plan.conflicts.length > 0) {
      stats.conflictDocs += 1;
      stats.conflicts.push({
        _id: doc._id,
        username: doc.username,
        userId: doc.userId,
        details: plan.conflicts,
      });
    }

    if (!plan.hasChanges) {
      if (plan.conflicts.length === 0) stats.unchanged += 1;
      continue;
    }

    if (dryRun) {
      stats.wouldUpdate += 1;
    } else {
      const res = await collection.updateOne({ _id: doc._id }, plan.update);
      if (res.modifiedCount > 0) stats.updated += 1;
    }
  }

  return stats;
}

async function runMigration({ db, uri, dryRun = true, logger = console } = {}) {
  let ownedConnection = null;
  let targetDb = db;

  if (!targetDb) {
    if (!uri) throw new Error('MONGO_URI or --uri is required to run migrateScoringFields');
    ownedConnection = await mongoose.createConnection(uri, {
      serverSelectionTimeoutMS: 15000,
      family: 4,
    }).asPromise();
    targetDb = ownedConnection.db;
  }

  try {
    const users = await migrateCollection(targetDb.collection('users'), planUserMigration, {
      dryRun,
      label: 'users',
    });
    const userstats = await migrateCollection(targetDb.collection('userstats'), planUserStatsMigration, {
      dryRun,
      label: 'userstats',
    });

    const summary = {
      dryRun,
      users,
      userstats,
      hasConflicts: users.conflictDocs > 0 || userstats.conflictDocs > 0,
    };

    if (logger && typeof logger.log === 'function') {
      logger.log(`[migrateScoringFields] mode=${dryRun ? 'DRY-RUN' : 'APPLY'}`);
      logger.log(JSON.stringify(summary, null, 2));
      if (summary.hasConflicts) {
        logger.log('[migrateScoringFields] ACTION REQUIRED: Resolve all reported conflicts before deploying the updated schema.');
      }
    }

    return summary;
  } finally {
    if (ownedConnection) {
      await ownedConnection.close();
    }
  }
}

function parseCliArgs(argv) {
  let apply = false;
  let dryRun = true;
  let uri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/tenali';

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--apply') {
      apply = true;
      dryRun = false;
    } else if (arg === '--dry-run') {
      apply = false;
      dryRun = true;
    } else if (arg === '--uri' && argv[i + 1]) {
      uri = argv[i + 1];
      i += 1;
    } else if (arg.startsWith('--uri=')) {
      uri = arg.slice('--uri='.length);
    }
  }

  return { apply, dryRun, uri };
}

if (require.main === module) {
  const { dryRun, uri } = parseCliArgs(process.argv.slice(2));
  runMigration({ uri, dryRun })
    .then((summary) => {
      if (summary.hasConflicts) process.exitCode = 2;
    })
    .catch((err) => {
      console.error('[migrateScoringFields] failed:', err);
      process.exit(1);
    });
}

module.exports = {
  USER_ALIAS_PAIRS,
  USER_STATS_ALIAS_PAIRS,
  planDocumentMigration,
  planUserMigration,
  planUserStatsMigration,
  runMigration,
  parseCliArgs,
};
