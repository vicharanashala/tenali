// Tests for Addition Learning Journey misconception helpers
// (src/lib/addition/misconceptions.js), describing the real behavior as written.
import { describe, expect, it } from 'vitest';
import {
  classifyMisconception,
  resolveAdaptiveRedirect,
} from './misconceptions';

describe('classifyMisconception', () => {
  it('returns concatenation when the answer matches leftCount followed by rightCount', () => {
    expect(classifyMisconception(2, 3, 23)).toBe('concatenation');
  });

  it('returns concatenation when the answer matches rightCount followed by leftCount', () => {
    expect(classifyMisconception(2, 3, 32)).toBe('concatenation');
  });

  it('returns counting-error when the answer is within 2 of the sum (inclusive)', () => {
    expect(classifyMisconception(2, 3, 6)).toBe('counting-error'); // off by +1
    expect(classifyMisconception(2, 3, 7)).toBe('counting-error'); // off by +2
    expect(classifyMisconception(3, 4, 5)).toBe('counting-error'); // off by -2
  });

  it('returns symbol-misunderstanding when the answer is neither concatenated nor within 2 of the sum', () => {
    expect(classifyMisconception(2, 3, 8)).toBe('symbol-misunderstanding'); // off by +3
    expect(classifyMisconception(3, 4, 1)).toBe('symbol-misunderstanding'); // off by -6
    expect(classifyMisconception(2, 4, 12)).toBe('symbol-misunderstanding'); // off by +6
  });

  it('checks concatenation before counting-error (e.g., 0 + 3 with answer 3)', () => {
    expect(classifyMisconception(0, 3, 3)).toBe('concatenation');
  });
});

describe('resolveAdaptiveRedirect', () => {
  it('returns null when misconceptions is null, undefined, or empty', () => {
    expect(resolveAdaptiveRedirect(null, 'pre-symbol-addition')).toBeNull();
    expect(resolveAdaptiveRedirect(undefined, 'pre-symbol-addition')).toBeNull();
    expect(resolveAdaptiveRedirect([], 'pre-symbol-addition')).toBeNull();
  });

  it('returns null when no misconception appears at least twice', () => {
    expect(
      resolveAdaptiveRedirect(['counting-error'], 'pre-symbol-addition'),
    ).toBeNull();
    expect(
      resolveAdaptiveRedirect(
        ['counting-error', 'concatenation', 'symbol-misunderstanding'],
        'pre-symbol-addition',
      ),
    ).toBeNull();
  });

  it('redirects counting-error majority to try-it', () => {
    expect(
      resolveAdaptiveRedirect(
        ['counting-error', 'concatenation', 'counting-error'],
        'pre-symbol-addition',
      ),
    ).toBe('try-it');
  });

  it('redirects concatenation majority to pre-symbol-addition', () => {
    expect(
      resolveAdaptiveRedirect(
        ['concatenation', 'concatenation', 'counting-error'],
        'numeral-discovery',
      ),
    ).toBe('pre-symbol-addition');
  });

  it('returns null when symbol-misunderstanding majority would redirect forward from pre-symbol-addition', () => {
    expect(
      resolveAdaptiveRedirect(
        ['symbol-misunderstanding', 'symbol-misunderstanding', 'counting-error'],
        'pre-symbol-addition',
      ),
    ).toBeNull();
  });

  it('returns null when concatenation majority would redirect forward from try-it', () => {
    expect(
      resolveAdaptiveRedirect(
        ['concatenation', 'concatenation', 'counting-error'],
        'try-it',
      ),
    ).toBeNull();
  });

  it('returns null when the majority misconception is not in redirectMap', () => {
    expect(
      resolveAdaptiveRedirect(
        ['unknown-type', 'unknown-type', 'counting-error'],
        'pre-symbol-addition',
      ),
    ).toBeNull();
  });

  it('returns null when the resolved target equals currentPhase', () => {
    expect(
      resolveAdaptiveRedirect(
        ['concatenation', 'concatenation', 'counting-error'],
        'pre-symbol-addition',
      ),
    ).toBeNull();
    expect(
      resolveAdaptiveRedirect(
        ['symbol-misunderstanding', 'symbol-misunderstanding'],
        'numeral-discovery',
      ),
    ).toBeNull();
  });

  it('breaks ties at count >= 2 in favor of the first-seen misconception type', () => {
    expect(
      resolveAdaptiveRedirect(
        ['counting-error', 'counting-error', 'symbol-misunderstanding', 'symbol-misunderstanding'],
        'pre-symbol-addition',
      ),
    ).toBe('try-it');
  });
});
