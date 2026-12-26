import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { TILES } from './tiles.js';

const featuresDir = path.dirname(fileURLToPath(import.meta.url));
const appSource = fs.readFileSync(path.resolve(featuresDir, '..', 'App.jsx'), 'utf8');

describe('Written Methods tile fold (#206)', () => {
  it('replaces the 4 separate column tiles with a single written-methods tile', () => {
    const keys = TILES.map((t) => t.key);
    expect(keys).toContain('written-methods');
    expect(keys).not.toContain('column-addition');
    expect(keys).not.toContain('column-subtraction');
    expect(keys).not.toContain('column-multiplication');
    expect(keys).not.toContain('column-division');

    const tile = TILES.find((t) => t.key === 'written-methods');
    expect(tile.category).toBe('number-foundations');
  });

  it('keeps all 4 column-* deep links and registers written-methods in modeMap', () => {
    expect(appSource).toMatch(/'written-methods':\s*WrittenMethodsApp/);
    expect(appSource).toMatch(/'column-addition':\s*ColumnAdditionApp/);
    expect(appSource).toMatch(/'column-subtraction':\s*ColumnSubtractionApp/);
    expect(appSource).toMatch(/'column-multiplication':\s*ColumnMultiplicationApp/);
    expect(appSource).toMatch(/'column-division':\s*ColumnDivisionApp/);
  });
});
