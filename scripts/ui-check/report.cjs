// Turns a run folder (results.json, plus review.json if judge.cjs was run) into report.md.
// Usage: node report.cjs <run folder>
const fs = require('fs');
const path = require('path');

const dir = path.resolve(process.argv[2]);
const read = f => JSON.parse(fs.readFileSync(path.join(dir, f)));
const results = read('results.json');
const review = fs.existsSync(path.join(dir, 'review.json')) ? read('review.json') : null;

const run = results.modules.filter(m => !m.skipped);
const views = run.flatMap(m => Object.entries(m.views).map(([view, r]) => ({ name: m.name, view, ...r })));
const tested = views.filter(v => v.status === 'tested');
const answered = tested.filter(v => v.steps.some(s => /^(typed|chose)/.test(s)));

// Group identical problems so that one cause appearing in many modules is one line.
function group(pick) {
  const found = new Map();
  for (const v of tested) for (const key of new Set(pick(v))) {
    if (!found.has(key)) found.set(key, new Set());
    found.get(key).add(`${v.name} (${v.view})`);
  }
  return [...found].sort((a, b) => b[1].size - a[1].size);
}
const cell = s => String(s).replace(/\s+/g, ' ').replace(/[|<>]/g, c => '\\' + c);
const where = set => [...set].slice(0, 8).join(', ') + (set.size > 8 ? ` and ${set.size - 8} more` : '');

const out = [
  '# Tenali UI check', '',
  `Site: ${results.base}  `, `Run started: ${results.startedAt}  `, `Build: ${results.bundle}`, '',
  `- Module tiles found: ${results.tileCount}; in this run: ${results.modules.length}; skipped: ${results.modules.length - run.length}`,
  `- Views (module x screen size): ${views.length}; loaded and tested: ${tested.length}; not tested: ${views.length - tested.length}`,
  `- Views where the script answered a question: ${answered.length}. The others were only checked as far as it got.`,
];
const section = (title, rows) => {
  out.push('', `## ${title} (${rows.length})`, '');
  if (!rows.length) return out.push('None.');
  for (const [what, set] of rows) out.push(`- ${cell(what)}: ${where(set)}`);
};
// A lost connection shows up as net:: errors. Keep those apart: they may be the tester's own network.
const isNetwork = e => e.includes('net::ERR_');
section('Page errors', group(v => v.errors.filter(e => !isNetwork(e))));
section('Network errors (check they repeat before blaming the site)', group(v => v.errors.filter(isNetwork)));
section('Blank screen', group(v => [v.open, v.after].some(p => p && p.textLength < 20 && p.graphics === 0) ? ['Almost nothing on the screen'] : []));
section('Failed requests', group(v => v.failed));
section('Step could not be completed (may be the script, not the site)', group(v => v.stepError ? [v.stepError] : []));
section('Sideways scrolling', group(v => Math.max(v.open?.overflowPx || 0, v.after?.overflowPx || 0) > 2 ? ['Page is wider than the screen'] : []));
section('Controls hidden under a floating element', group(v => [...(v.open?.covered || []), ...(v.after?.covered || [])]));

const list = (title, items) => { if (items.length) out.push('', `## ${title} (${items.length})`, '', ...items.map(i => `- ${cell(i)}`)); };
list('Requests the script blocked on purpose', [...new Set(views.flatMap(v => v.blocked || []))]);
list('Not tested', views.filter(v => v.status !== 'tested').map(v => `${v.name} (${v.view}): ${v.reason}`));
list('Skipped', results.modules.filter(m => m.skipped).map(m => `${m.name}: ${m.skipped}`));
list('No step tried', tested.filter(v => !v.steps.length).map(v => `${v.name} (${v.view})`));

if (review) {
  const all = Object.values(review).flatMap(r => (r.findings || []).map(f => ({ name: r.name, ...f })));
  out.push('', `## Claude screenshot review (${all.length})`, '', 'These are a model\'s reading of the screenshots. Check each one before filing it as a bug.');
  for (const level of ['high', 'medium', 'low']) {
    const rows = all.filter(f => f.severity === level);
    if (rows.length) out.push('', `### ${level} (${rows.length})`, '', ...rows.map(f => `- **${cell(f.name)}** (${f.view}): ${cell(f.problem)}`));
  }
  list('Not reviewed', Object.values(review).filter(r => r.error).map(r => `${r.name}: ${r.error}`));
}

fs.writeFileSync(path.join(dir, 'report.md'), out.join('\n') + '\n');
console.log(path.join(dir, 'report.md'));
