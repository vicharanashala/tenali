import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, waitFor } from '@testing-library/react';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { useQuizHintsAndXp } from './useHints.jsx';

const thisDir = path.dirname(fileURLToPath(import.meta.url));
const clientSrcDir = path.resolve(thisDir, '../..');

function HookHarness({ concept = 'mix', finished, score = 5, totalQ = 5 }) {
  const { xpBreakdown } = useQuizHintsAndXp(concept, finished, score, totalQ, false, []);
  return <div data-testid="xp">{xpBreakdown ? xpBreakdown.totalAward : 'pending'}</div>;
}

describe('useQuizHintsAndXp (#517 no-undef fix)', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('awards guest XP via changeXp without throwing ReferenceError', async () => {
    localStorage.setItem('tenali_xp', '300');
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        guest: true,
        totalAward: 25,
        correctXp: 25,
        perfectScoreBonus: 0,
        bonusAmount: 0,
      }),
    }));

    const { getByTestId } = render(<HookHarness concept="mix" finished={true} score={5} totalQ={5} />);

    await waitFor(() => {
      expect(getByTestId('xp').textContent).toBe('25');
    });
    expect(localStorage.getItem('tenali_xp')).toBe('325');
  });

  it('updates local XP balance and dispatches float event for signed-in completions', async () => {
    const floatEvents = [];
    const onFloat = (e) => floatEvents.push(e.detail);
    window.addEventListener('tenali-xp-float', onFloat);

    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        guest: false,
        balance: 450,
        totalAward: 50,
        correctXp: 40,
        perfectScoreBonus: 10,
        bonusAmount: 0,
      }),
    }));

    try {
      const { getByTestId } = render(<HookHarness concept="gym" finished={true} score={10} totalQ={10} />);

      await waitFor(() => {
        expect(getByTestId('xp').textContent).toBe('50');
      });
      expect(localStorage.getItem('tenali_xp')).toBe('450');
      expect(floatEvents).toEqual([{ diff: 50 }]);
    } finally {
      window.removeEventListener('tenali-xp-float', onFloat);
    }
  });
});

describe('RandomMixApp, GymApp, and modeMap regression checks (#517)', () => {
  it('declares finished and question-count variables before useQuizHintsAndXp in GymApp and RandomMixApp', () => {
    const appSource = fs.readFileSync(path.join(clientSrcDir, 'App.jsx'), 'utf8');

    const gymMatch = appSource.match(/function GymApp\([\s\S]*?useQuizHintsAndXp\('gym',\s*(\w+),\s*\w+,\s*(\w+)/);
    expect(gymMatch).not.toBeNull();
    expect(gymMatch[1]).toBe('finished');
    expect(gymMatch[0]).toContain('const finished =');
    expect(gymMatch[0]).toContain(`const [${gymMatch[2]},`);

    const mixMatch = appSource.match(/function RandomMixApp\([\s\S]*?useQuizHintsAndXp\('mix',\s*(\w+),\s*\w+,\s*(\w+)/);
    expect(mixMatch).not.toBeNull();
    expect(mixMatch[1]).toBe('finished');
    expect(mixMatch[0]).toContain('const finished =');
    expect(mixMatch[0]).toContain(`const [${mixMatch[2]},`);
  });

  it('has no no-undef suppressions left for App.jsx or useHints.jsx', () => {
    const suppressions = JSON.parse(
      fs.readFileSync(path.resolve(clientSrcDir, '..', 'eslint-suppressions.json'), 'utf8'),
    );
    expect(suppressions['src/App.jsx']?.['no-undef']).toBeUndefined();
    expect(suppressions['src/components/HintSystem/useHints.jsx']?.['no-undef']).toBeUndefined();
  });

  it('maps every modeMap entry in App.jsx to a defined or imported identifier', () => {
    const appSource = fs.readFileSync(path.join(clientSrcDir, 'App.jsx'), 'utf8');
    const modeMapMatch = appSource.match(/const modeMap = \{([\s\S]*?)\n {2}\}/);
    expect(modeMapMatch).not.toBeNull();

    const entries = [...modeMapMatch[1].matchAll(/^\s*(?:'[^']+'|[a-zA-Z0-9_]+)\s*:\s*([A-Za-z0-9_]+)/gm)];
    expect(entries.length).toBeGreaterThan(80);

    for (const [, target] of entries) {
      const declRegex = new RegExp(`(?:function|const|class)\\s+${target}\\b|import\\s+(?:[^;]*\\b)?${target}\\b`);
      expect(appSource).toMatch(declRegex);
    }
  });
});
