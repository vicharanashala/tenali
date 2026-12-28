import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { TILES } from './tiles.js';

const featuresDir = path.dirname(fileURLToPath(import.meta.url));
const appSource = fs.readFileSync(path.resolve(featuresDir, '..', 'App.jsx'), 'utf8');

const GYM_KEYS = [
  'gymdecimals',
  'funcgym',
  'dotprodgym',
  'fracaddgym',
  'lineqgym',
  'indicesgym',
  'polygym',
];

describe('Gym tile fold (#204)', () => {
  it('tags all 7 gym tiles with valid foldInto parent keys', () => {
    const visibleKeys = new Set(TILES.filter((t) => !t.foldInto).map((t) => t.key));
    for (const key of GYM_KEYS) {
      const tile = TILES.find((t) => t.key === key);
      expect(tile).toBeDefined();
      expect(tile.foldInto).toBeTruthy();
      expect(visibleKeys.has(tile.foldInto)).toBe(true);
      expect(visibleKeys.has(key)).toBe(false);
    }
  });

  it('filters foldInto tiles out of regularApps while keeping modeMap entries', () => {
    expect(appSource).toContain('const regularApps = TILES.filter((t) => !t.foldInto)');
    for (const key of GYM_KEYS) {
      expect(appSource).toMatch(new RegExp(`\\b${key}:\\s*\\w+App`));
    }
  });
});
