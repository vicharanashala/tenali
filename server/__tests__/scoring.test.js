'use strict';
// Unit tests for server/lib/scoring.js — the central reward rule-book (issue #88).
// Pure-function tests: no mocks, no DB, no Express. Runs as part of `npm test`.

const {
  REWARD_RULES,
  DIFFICULTY_KEYS,
  MILESTONE_EVENTS,
  difficultyKey,
  coinsForCorrectAnswer,
  coinsForIncorrectAnswer,
  coinsForHintUnlock,
  coinsForReviewCompletion,
  coinsForTopicBadge,
  coinsForCollectionCompletion,
  coinsForTransferWin,
  coinsForDailyCheckin,
  coinsForFirstLoginMerge,
  coinsForCorrectStat,
  xpForLessonAnswer,
  xpForLessonNoHintBonus,
  xpForLessonPerfectScore,
  xpForGuessMindWin,
  isStreakMilestone,
  streakMilestones,
  streakMilestoneEvent,
} = require('../lib/scoring');

// ── difficultyKey ───────────────────────────────────────────────────────────
describe('difficultyKey', () => {
  test.each([0, 1, 2, 3])('number %i → matching key', (n) => {
    expect(difficultyKey(n)).toBe(DIFFICULTY_KEYS[n]);
  });
  test('clips numbers above 3', () => {
    expect(difficultyKey(99)).toBe('extrahard');
  });
  test('clamps negative numbers to easy', () => {
    expect(difficultyKey(-1)).toBe('easy');
  });
  test.each(['easy', 'medium', 'hard', 'extrahard'])(
    'passes through string %i',
    (k) => expect(difficultyKey(k)).toBe(k)
  );
  test('unknown strings collapse to easy', () => {
    expect(difficultyKey('foo')).toBe('easy');
    expect(difficultyKey(undefined)).toBe('easy');
    expect(difficultyKey(null)).toBe('easy');
  });
});

// ── coinsForCorrectAnswer ────────────────────────────────────────────────────
describe('coinsForCorrectAnswer', () => {
  test('today every difficulty pays 10 coins + 10 XP (server/lil/studentState.js)', () => {
    expect(coinsForCorrectAnswer('easy')).toEqual({ coins: 10, xp: 10 });
    expect(coinsForCorrectAnswer('medium')).toEqual({ coins: 10, xp: 10 });
    expect(coinsForCorrectAnswer('hard')).toEqual({ coins: 10, xp: 10 });
    expect(coinsForCorrectAnswer('extrahard')).toEqual({ coins: 10, xp: 10 });
  });
  test('numeric difficulty maps to the same table', () => {
    expect(coinsForCorrectAnswer(0)).toEqual({ coins: 10, xp: 10 });
    expect(coinsForCorrectAnswer(3)).toEqual({ coins: 10, xp: 10 });
  });
  test('speed doubles coins, keeps XP identical', () => {
    const standard = coinsForCorrectAnswer('medium');
    const speedy = coinsForCorrectAnswer('medium', { speed: true });
    expect(speedy.xp).toBe(standard.xp);
    expect(speedy.coins).toBe(standard.coins * 2);
  });
  test('speed-run pays 20 coins + 10 XP at every difficulty', () => {
    expect(coinsForCorrectAnswer('easy', { speed: true })).toEqual({ coins: 20, xp: 10 });
    expect(coinsForCorrectAnswer('extrahard', { speed: true })).toEqual({ coins: 20, xp: 10 });
  });
  test('returns a fresh object per call (no shared references)', () => {
    const a = coinsForCorrectAnswer('easy');
    const b = coinsForCorrectAnswer('easy');
    expect(a).not.toBe(b);
    a.coins = 999;
    expect(b.coins).toBe(10);
  });
});

// ── coinsForIncorrectAnswer ──────────────────────────────────────────────────
describe('coinsForIncorrectAnswer', () => {
  test('effort XP only, zero coins', () => {
    expect(coinsForIncorrectAnswer()).toEqual({ coins: 0, xp: 2 });
  });
});

// ── coinsForHintUnlock ───────────────────────────────────────────────────────
describe('coinsForHintUnlock', () => {
  test('tier 1/2/3 cost matches hintSpecs.js#COSTS', () => {
    expect(coinsForHintUnlock(1)).toBe(5);
    expect(coinsForHintUnlock(2)).toBe(8);
    expect(coinsForHintUnlock(3)).toBe(10);
  });
  test('clamps out-of-range tiers', () => {
    expect(coinsForHintUnlock(0)).toBe(5);
    expect(coinsForHintUnlock(99)).toBe(10);
    expect(coinsForHintUnlock(-1)).toBe(5);
  });
  test('non-numeric input → tier 1', () => {
    expect(coinsForHintUnlock('loud')).toBe(5);
  });
});

// ── coinsForReviewCompletion ─────────────────────────────────────────────────
describe('coinsForReviewCompletion', () => {
  test('15 coins, 15 XP per review session (server/routes/review.js)', () => {
    expect(coinsForReviewCompletion()).toEqual({ coins: 15, xp: 15 });
  });
});

// ── coinsForTopicBadge ──────────────────────────────────────────────────────
describe('coinsForTopicBadge', () => {
  test('every level currently awards zero — server/progress.js does not pay out on badge unlock', () => {
    expect(coinsForTopicBadge('bronze')).toEqual({ coins: 0, xp: 0 });
    expect(coinsForTopicBadge('silver')).toEqual({ coins: 0, xp: 0 });
    expect(coinsForTopicBadge('gold')).toEqual({ coins: 0, xp: 0 });
  });
  test('started awards zero reward', () => {
    expect(coinsForTopicBadge('started')).toEqual({ coins: 0, xp: 0 });
  });
  test('unknown levels collapse to started', () => {
    expect(coinsForTopicBadge('platinum')).toEqual({ coins: 0, xp: 0 });
  });
});

// ── coinsForCollectionCompletion ─────────────────────────────────────────────
describe('coinsForCollectionCompletion', () => {
  test('per-collection override wins', () => {
    expect(coinsForCollectionCompletion({ coinReward: 175 }))
      .toEqual({ coins: 175, xp: 0 });
  });
  test('falls back to the rule-book default when missing', () => {
    expect(coinsForCollectionCompletion({}))
      .toEqual({ coins: 100, xp: 0 });
    expect(coinsForCollectionCompletion(null))
      .toEqual({ coins: 100, xp: 0 });
  });
  test('non-numeric coinReward falls back to default', () => {
    expect(coinsForCollectionCompletion({ coinReward: 'lots' }))
      .toEqual({ coins: 100, xp: 0 });
  });
});

// ── coinsForTransferWin ─────────────────────────────────────────────────────
describe('coinsForTransferWin', () => {
  test('awards 150 coins, no XP', () => {
    expect(coinsForTransferWin()).toEqual({ coins: 150, xp: 0 });
  });
});

// ── coinsForDailyCheckin ────────────────────────────────────────────────────
describe('coinsForDailyCheckin', () => {
  test('5 XP, 0 coins', () => {
    expect(coinsForDailyCheckin()).toEqual({ coins: 0, xp: 5 });
  });
});

// ── lesson, merge, correct-answer and Read Tenali's Mind XP ──────────────────
describe('lesson-complete XP', () => {
  test.each([[0, 2], [1, 3], [2, 4], [3, 5], ['easy', 2], ['extra_hard', 5], ['extra hard', 5]])(
    'difficulty %s pays %i XP', (difficulty, xp) => {
      expect(xpForLessonAnswer(difficulty, 'addition')).toBe(xp);
    });
  test('no difficulty: 2 for games and drills, 3 for lessons', () => {
    expect(xpForLessonAnswer(undefined, 'Vocab')).toBe(2);
    expect(xpForLessonAnswer(undefined, 'addition')).toBe(3);
  });
  test('no-hint bonus falls by 10 for each hint and has conditions', () => {
    expect(xpForLessonNoHintBonus({ questions: 10, correct: 1 })).toBe(50);
    expect(xpForLessonNoHintBonus({ questions: 10, correct: 1, hintsUsed: 2 })).toBe(30);
    expect(xpForLessonNoHintBonus({ questions: 10, correct: 1, hintsUsed: 7 })).toBe(0);
    expect(xpForLessonNoHintBonus({ questions: 9, correct: 9 })).toBe(0);
    expect(xpForLessonNoHintBonus({ questions: 10, correct: 0 })).toBe(0);
    expect(xpForLessonNoHintBonus({ questions: 10, correct: 10, solved: true })).toBe(0);
  });
  test.each([[9, 0], [10, 10], [20, 60], [30, 100], [40, 100]])(
    'a perfect score on %i questions pays %i XP', (questions, xp) => {
      expect(xpForLessonPerfectScore({ questions, correct: questions })).toBe(xp);
    });
  test('no perfect bonus with a wrong answer or after Solve', () => {
    expect(xpForLessonPerfectScore({ questions: 10, correct: 9 })).toBe(0);
    expect(xpForLessonPerfectScore({ questions: 10, correct: 10, solved: true })).toBe(0);
  });
});

describe('merge and correct-answer XP', () => {
  test('first login merge pays 25 XP', () => {
    expect(coinsForFirstLoginMerge()).toEqual({ coins: 0, xp: 25 });
  });
  test('a correct answer pays 1 XP, at most 200 per hour', () => {
    expect(coinsForCorrectStat()).toEqual({ coins: 0, xp: 1 });
    expect(REWARD_RULES.CORRECT_STAT.maxPerHour).toBe(200);
  });
});

describe("Read Tenali's Mind XP", () => {
  test('matches the amounts the route pays', () => {
    const win = (extra) => xpForGuessMindWin({ worldId: 'number_kingdom', ...extra });
    expect(win({})).toBe(130);
    expect(win({ wrongGuesses: 1 })).toBe(91);
    expect(win({ wrongGuesses: 2 })).toBe(52);
    expect(win({ hintsUsed: 1 })).toBe(100);
    expect(win({ streak: 2 })).toBe(150);
    expect(win({ streak: 9 })).toBe(180);
    expect(win({ replay: true })).toBe(0);
    expect(xpForGuessMindWin({ worldId: 'data_logic' })).toBe(250);
  });
});

// ── streak milestone predicates ──────────────────────────────────────────────
describe('streak milestones', () => {
  test('STREAK_MILESTONES is the documented [3, 7, 15, 30]', () => {
    expect(streakMilestones()).toEqual([3, 7, 15, 30]);
    expect(REWARD_RULES.STREAK_MILESTONES).toEqual([3, 7, 15, 30]);
  });
  test('isStreakMilestone flags exactly the threshold values', () => {
    [0, 1, 2, 3, 6, 7, 8, 14, 15, 29, 30, 31].forEach((d) => {
      const expected = d === 3 || d === 7 || d === 15 || d === 30;
      expect(isStreakMilestone(d)).toBe(expected);
    });
  });
  test('streakMilestoneEvent formats the event string', () => {
    expect(streakMilestoneEvent(7)).toBe('Reached a 7-Day Streak!');
    expect(streakMilestoneEvent(30)).toBe('Reached a 30-Day Streak!');
  });
  test('MILESTONE_EVENTS exports stable factory functions', () => {
    expect(MILESTONE_EVENTS.JOINED).toBe('Joined Tenali');
    expect(MILESTONE_EVENTS.TOPIC_GOLD('Fractions')).toBe('Unlocked Gold in Fractions');
    expect(MILESTONE_EVENTS.COLLECTION('Multiplication Masters'))
      .toBe('Mastered Multiplication Masters');
  });
});

// ── tables are frozen (regression guard) ─────────────────────────────────────
describe('rule-book tables are immutable', () => {
  test('REWARD_RULES cannot be reassigned properties', () => {
    expect(() => { REWARD_RULES.NEW_RULE = {}; }).toThrow();
  });
  test('nested QUIZ_CORRECT entries are also frozen', () => {
    expect(() => { REWARD_RULES.QUIZ_CORRECT.easy.coins = 999; }).toThrow();
  });
});