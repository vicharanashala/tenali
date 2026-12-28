/**
 * REVIEW & DAILY WARMUP ROUTER (RFC 0001)
 *
 * Endpoints:
 * - GET  /api/review/daily-warmup          Returns 3 spaced-review questions and weekly habit status
 * - POST /api/review/daily-warmup/complete Records warmup completion, updates weekly streak, and awards XP
 */

const express = require('express');
const router = express.Router();
const auth = require('../auth');
const logger = require('../lib/logger');
const {
  selectWarmupTopics,
  generateWarmupQuestion,
  normalizeWeeklyHabit,
  isWarmupCompletedToday,
  recordWarmupCompletion,
  updateLadderForSession,
  normalizeTopic,
  getTodayDateString
} = require('../lib/dailyWarmup');

// XP (and the matching coins) for the first warmup completed each day.
const WARMUP_XP = 15;
// Placeholder mastery until BKT is wired in (#289); not a computed value.
const PLACEHOLDER_MASTERY = 0.6;

// Helper to safely extract user (registered or null for guests)
async function getOptionalUser(req) {
  const authHeader = req.get('authorization') || '';
  const m = /^Bearer\s+(.+)$/i.exec(authHeader);
  if (!m) return null;

  try {
    const jwt = require('jsonwebtoken');
    const payload = jwt.verify(m[1], auth.JWT_SECRET);
    if (payload && payload.username) {
      const mongoose = require('mongoose');
      if (mongoose.connection.readyState === 1) {
        try {
          const dbUser = await auth.User.findById(payload.sub || payload.username);
          if (dbUser) return dbUser;
        } catch (dbErr) {
          logger.error(null, '[review] DB query error:', dbErr.message);
        }
      }
    }
  } catch (e) {
    // Guest or expired token - continue as guest
  }
  return null;
}

/**
 * GET /api/review/daily-warmup
 * Serves 3 questions chosen by spaced-review decay priority and returns the
 * weekly habit state. Mastery is a placeholder value until #289 wires in BKT.
 */
router.get('/daily-warmup', async (req, res) => {
  try {
    const user = await getOptionalUser(req);
    const guestHabit = (() => {
      try { return req.query.guestHabit ? JSON.parse(req.query.guestHabit) : null; } catch { return null; }
    })();
    const guestLadder = (() => {
      try { return req.query.guestLadder ? JSON.parse(req.query.guestLadder) : {}; } catch { return {}; }
    })();

    let practicedTopics = [];
    let habit = null;

    if (user) {
      // Extract topics the user has previously practiced
      if (Array.isArray(user.completedTopics) && user.completedTopics.length > 0) {
        practicedTopics = user.completedTopics.map(t => ({
          topic: normalizeTopic(t),
          pMastery: PLACEHOLDER_MASTERY,
          lastPracticedAt: user.lastActiveDate || user.createdAt
        }));
      }

      habit = normalizeWeeklyHabit(user.weeklyHabit || {});
    } else {
      // Guest learner: accept topics passed from localStorage['tenali-completed-topics']
      if (req.query.topics) {
        const raw = typeof req.query.topics === 'string'
          ? req.query.topics.split(',')
          : (Array.isArray(req.query.topics) ? req.query.topics : []);
        practicedTopics = raw.filter(Boolean).map((t, idx) => ({
          topic: normalizeTopic(t),
          pMastery: Math.max(0.2, 0.5 - idx * 0.1),
          lastPracticedAt: Date.now() - (idx + 1) * 2 * 86400000
        }));
      }
      habit = normalizeWeeklyHabit(guestHabit || {});
    }

    const selectedTopics = selectWarmupTopics(practicedTopics, 3, user ? (user.spacingLadder || {}) : guestLadder);
    const questions = selectedTopics.map(st => generateWarmupQuestion(st.topic, 'easy'));
    const completedToday = isWarmupCompletedToday(habit);

    res.json({
      success: true,
      date: getTodayDateString(),
      completedToday,
      questions,
      weeklyHabit: {
        targetDaysPerWeek: habit.targetDaysPerWeek,
        currentWeekYear: habit.currentWeekYear,
        activeDaysThisWeek: habit.activeDaysThisWeek,
        daysCompletedThisWeek: habit.activeDaysThisWeek.length,
        weeklyStreak: habit.weeklyStreak,
        targetMet: habit.activeDaysThisWeek.length >= habit.targetDaysPerWeek
      }
    });
  } catch (err) {
    logger.error(null, '[review] GET /daily-warmup error:', err);
    res.status(500).json({ error: 'Failed to generate daily warmup', details: err.message });
  }
});

/**
 * GET /api/review/daily-warmup/reinforce
 * Generates targeted reinforcement questions for a topic the user made a mistake on.
 */
router.get('/daily-warmup/reinforce', async (req, res) => {
  try {
    const topic = (req.query.topic || 'addition').toLowerCase().trim();
    const count = Math.min(4, Math.max(1, parseInt(req.query.count, 10) || 2));
    const questions = [];
    for (let i = 0; i < count; i++) {
      questions.push(generateWarmupQuestion(topic, 'easy'));
    }
    res.json({
      success: true,
      topic,
      questions
    });
  } catch (err) {
    logger.error(null, '[review] GET /daily-warmup/reinforce error:', err);
    res.status(500).json({ error: 'Failed to generate reinforcement questions', details: err.message });
  }
});

/**
 * POST /api/review/daily-warmup/complete
 * Submits the completed warmup session and updates the weekly habit tracker.
 * The first completion of the day moves the spacing ladder and, for
 * logged-in users, awards XP and coins. Repeat completions on the same day
 * change neither, so re-POSTing cannot farm XP. Guests get no XP.
 */
router.post('/daily-warmup/complete', express.json(), async (req, res) => {
  try {
    const user = await getOptionalUser(req);
    const guestHabit = req.body.guestHabit || null;
    const guestLadder = req.body.guestLadder || {};
    const results = Array.isArray(req.body.results) ? req.body.results : [];

    const baseHabit = user ? (user.weeklyHabit || {}) : (guestHabit || {});
    // Checked before recording, the same way the habit counter is protected.
    const alreadyCompletedToday = isWarmupCompletedToday(baseHabit);
    const result = recordWarmupCompletion(baseHabit);

    // Update spacing ladder rungs [1, 3, 7, 14, 30]: at most one step per
    // topic per session, and only on the first completion of the day.
    const storedLadder = user?.spacingLadder ? JSON.parse(JSON.stringify(user.spacingLadder)) : { ...guestLadder };
    const { ladder: currentLadder, updates: ladderUpdates } = alreadyCompletedToday
      ? { ladder: storedLadder, updates: [] }
      : updateLadderForSession(storedLadder, results);

    const xpAwarded = user && !alreadyCompletedToday ? WARMUP_XP : 0;

    if (user) {
      user.weeklyHabit = result.habit;
      user.spacingLadder = currentLadder;
      // spacingLadder is a Mixed path: tell Mongoose it changed.
      if (typeof user.markModified === 'function') user.markModified('spacingLadder');
      if (xpAwarded > 0) {
        user.xp = (user.xp || 0) + xpAwarded;
        user.coins = (user.coins || 0) + xpAwarded;
        user.totalSolved = (user.totalSolved || 0) + (results.length || 3);
      }

      const mongoose = require('mongoose');
      if (mongoose.connection.readyState === 1 && typeof user.save === 'function') {
        await user.save();
      }
    }

    res.json({
      success: true,
      xpAwarded,
      alreadyCompletedToday,
      justAchievedTarget: result.justAchievedTarget,
      spacingLadder: currentLadder,
      ladderUpdates,
      weeklyHabit: {
        targetDaysPerWeek: result.targetDaysPerWeek,
        currentWeekYear: result.habit.currentWeekYear,
        activeDaysThisWeek: result.habit.activeDaysThisWeek,
        daysCompletedThisWeek: result.daysCompletedThisWeek,
        weeklyStreak: result.weeklyStreak,
        targetMet: result.targetMet,
        lastWarmupCompletedAt: result.habit.lastWarmupCompletedAt
      },
      message: result.justAchievedTarget
        ? '🎉 Congratulations! You achieved your 3-day weekly mastery target!'
        : alreadyCompletedToday
          ? "🌟 Nice extra practice! Today's warmup was already counted."
          : '🌟 Great job completing your daily warmup!'
    });
  } catch (err) {
    logger.error(null, '[review] POST /daily-warmup/complete error:', err);
    res.status(500).json({ error: 'Failed to complete daily warmup', details: err.message });
  }
});

module.exports = router;
