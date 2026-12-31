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

describe('Visual Math tile (#218)', () => {
  it('exposes visual-math once on the home grid without duplicating math-lab', () => {
    const matches = TILES.filter((t) => t.key === 'visual-math');
    expect(matches).toHaveLength(1);
    expect(matches[0].foldInto).toBeUndefined();
    expect(matches[0].category).toBe('number-foundations');
    expect(TILES.filter((t) => t.key === 'math-lab')).toHaveLength(1);
  });

  it('keeps visual-math mapped to VisualMathApp in modeMap', () => {
    expect(appSource).toMatch(/'visual-math':\s*VisualMathApp/);
  });
});

describe('Visual Math Lab Redux ship decision (#248)', () => {
  const mathLabHubSource = fs.readFileSync(path.resolve(featuresDir, '..', 'apps', 'MathLabHubApp.jsx'), 'utf8');
  const reduxSource = fs.readFileSync(path.resolve(featuresDir, '..', 'VisualMathLabRedux.jsx'), 'utf8');

  it('exposes exactly one visual-math-lab-redux tile under number-foundations alongside math-lab', () => {
    const keys = TILES.map((t) => t.key);
    expect(keys).toContain('math-lab');

    const reduxTiles = TILES.filter((t) => t.key === 'visual-math-lab-redux');
    expect(reduxTiles).toHaveLength(1);
    expect(reduxTiles[0]).toMatchObject({
      key: 'visual-math-lab-redux',
      name: 'Visual Math Lab Redux',
      subtitle: '6 gamified multiplication & division quizzes',
      category: 'number-foundations',
    });
    expect(reduxTiles[0].foldInto).toBeUndefined();
  });

  it('keeps visual-math-lab-redux registered in modeMap and preserved in MathLabHubApp', () => {
    expect(appSource).toMatch(/'visual-math-lab-redux':\s*VisualMathLabRedux/);
    expect(mathLabHubSource).toMatch(/key:\s*'visual-math-lab-redux'/);
    expect(appSource).toMatch(/'visual-math-lab-redux':\s*`\/api\/visual-math-lab-redux`/);
  });

  it('labels Visual Math Lab Redux distinctly from VisualMathApp (#218)', () => {
    expect(mathLabHubSource).toMatch(/key:\s*'visual-math-lab-redux'[\s\S]*?name:\s*'Visual Math Lab Redux'/);
    expect(reduxSource).toContain('>Visual Math Lab Redux</h1>');
    expect(reduxSource).not.toContain('>Multiplication &amp; division</h1>');
  });
});
