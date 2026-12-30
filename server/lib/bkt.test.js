'use strict';
// Unit tests for server/lib/bkt.js — the canonical BKT implementation.
// These are pure-function tests: no mocks, no DB, no Express.
// Run with: npm run test:bkt   (or as part of `npm test` in server/)

const { bktUpdate, DEFAULT_PARAMS, clamp } = require('./bkt');

describe('clamp', () => {
  it('clamps below epsilon to epsilon', () => {
    expect(clamp(0)).toBe(0.01);
  });

  it('clamps above 1-epsilon to 1-epsilon', () => {
    expect(clamp(1)).toBe(0.99);
  });

  it('passes midpoint through unchanged', () => {
    expect(clamp(0.5)).toBe(0.5);
  });

  it('clamps negative values to epsilon', () => {
    expect(clamp(-1)).toBe(0.01);
  });

  it('clamps values > 1 to 1-epsilon', () => {
    expect(clamp(2)).toBe(0.99);
  });

  it('passes in-range value through with custom lo/hi', () => {
    expect(clamp(0.3, 0.2, 0.8)).toBe(0.3);
  });

  it('clamps below custom lo to lo', () => {
    expect(clamp(0.1, 0.2, 0.8)).toBe(0.2);
  });

  it('clamps above custom hi to hi', () => {
    expect(clamp(0.9, 0.2, 0.8)).toBe(0.8);
  });
});

describe('validateParams', () => {
  it('throws degenerate error when pGuess=0.5', () => {
    expect(() => bktUpdate(0.5, true, { ...DEFAULT_PARAMS, pGuess: 0.5 })).toThrow(/Degenerate/);
  });

  it('throws degenerate error when pSlip=0.5', () => {
    expect(() => bktUpdate(0.5, true, { ...DEFAULT_PARAMS, pSlip: 0.5 })).toThrow(/Degenerate/);
  });
});

describe('bktUpdate', () => {
  it('raises posterior and pMasteryNext on a correct answer within clamp bounds', () => {
    const { posterior, pMasteryNext } = bktUpdate(0.3, true);
    expect(posterior).toBeGreaterThan(0.3);
    expect(pMasteryNext).toBeGreaterThan(posterior);
    expect(pMasteryNext).toBeLessThanOrEqual(0.99);
    expect(pMasteryNext).toBeGreaterThanOrEqual(0.01);
  });

  it('lowers posterior on an incorrect answer and never lowers pMasteryNext below posterior', () => {
    const { posterior, pMasteryNext } = bktUpdate(0.7, false);
    expect(posterior).toBeLessThan(0.7);
    expect(pMasteryNext).toBeGreaterThanOrEqual(posterior);
  });

  it('raises mastery more on a level solve (isCorrect=true) than isCorrect=false (#290)', () => {
    const prior = 0.3;
    const { pMasteryNext: afterSolve } = bktUpdate(prior, true);
    const { pMasteryNext: afterWrongFlag } = bktUpdate(prior, false);
    expect(afterSolve).toBeGreaterThan(prior);
    expect(afterSolve).toBeGreaterThan(afterWrongFlag);
  });

  it('keeps single-answer jump small via smoothing factor (SMOOTHING_FACTOR=0.11)', () => {
    const { pMasteryNext } = bktUpdate(0.01, true);
    expect(pMasteryNext).toBeLessThan(0.20);
  });

  it('converges above 0.8 after 30 correct answers from pInit=0.3', () => {
    let p = DEFAULT_PARAMS.pInit;
    for (let i = 0; i < 30; i++) {
      ({ pMasteryNext: p } = bktUpdate(p, true));
    }
    expect(p).toBeGreaterThan(0.8);
  });

  it('converges below 0.7 after 20 wrong answers from 0.9', () => {
    let p = 0.9;
    for (let i = 0; i < 20; i++) {
      ({ pMasteryNext: p } = bktUpdate(p, false));
    }
    expect(p).toBeLessThan(0.7);
  });
});

describe('DEFAULT_PARAMS', () => {
  it('are non-degenerate', () => {
    expect(DEFAULT_PARAMS.pGuess).toBeLessThan(0.5);
    expect(DEFAULT_PARAMS.pSlip).toBeLessThan(0.5);
  });
});
