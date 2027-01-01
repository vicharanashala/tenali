// Visits every module tile on a live Tenali site as a guest, tries one step, records problems.
// Usage: node crawl.cjs [--base URL] [--only "Addition,Angles"] [--limit N] [--out DIR]
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright-core');

const arg = (name, dflt) => { const i = process.argv.indexOf('--' + name); return i > 0 ? process.argv[i + 1] : dflt; };
const BASE = arg('base', 'https://tenali.fun/summership/').replace(/\/?$/, '/');
const OUT = arg('out', path.join(__dirname, 'runs', new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-')));
const ONLY = arg('only', '').split(',').filter(Boolean);
const LIMIT = Number(arg('limit', 0));
const DELAY = 1200; // pause between modules: this is a live server

const VIEWPORTS = {
  desktop: { viewport: { width: 1280, height: 800 } },
  phone: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true },
};
// Never started: they affect other people or run code on the server.
const SKIP = /battle|duel|playground|multiplayer/i;
const NEVER_CLICK = /log ?in|sign ?(in|up|out)|register|account|feedback|report|share|delete|reset all|home|back|quit|exit/i;
const BLOCKED_WRITES = /auth|login|register|signup|feedback|report|battle|room|proctor|playground|progress|profile|emotions|award|merge-guest|unlock|complete/i;

const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'x';

async function openList(page) {
  // A dropped network must not look like a site bug: retry before giving up.
  for (let attempt = 1; ; attempt++) {
    try { await page.goto(BASE + '?view=puzzles', { waitUntil: 'networkidle', timeout: 45000 }); break; }
    catch (e) { if (attempt === 5) throw e; await new Promise(r => setTimeout(r, attempt * 10000)); }
  }
  await page.locator('button.menu-card').first().waitFor({ timeout: 20000 });
  const skip = page.locator('button.tour-skip-btn');
  if (await skip.waitFor({ timeout: 3000 }).then(() => true, () => false)) await skip.click();
}

const inspect = page => page.evaluate(() => {
  const vw = document.documentElement.clientWidth;
  const text = document.body.innerText.trim();
  const visible = el => { const r = el.getBoundingClientRect(); const s = getComputedStyle(el); return r.width > 4 && r.height > 4 && s.visibility !== 'hidden' && s.display !== 'none'; };
  const name = el => (el.innerText || el.getAttribute('aria-label') || el.className || el.tagName).toString().replace(/\s+/g, ' ').trim().slice(0, 40);
  const covered = [];
  for (const el of document.querySelectorAll('button, input, select, textarea, a[href]')) {
    if (!visible(el)) continue;
    const r = el.getBoundingClientRect();
    const x = r.left + r.width / 2, y = r.top + r.height / 2;
    if (x < 0 || y < 0 || x > vw || y > innerHeight) continue;
    const top = document.elementFromPoint(x, y);
    if (!top || el === top || el.contains(top) || top.contains(el)) continue;
    let f = top;
    while (f && getComputedStyle(f).position !== 'fixed') f = f.parentElement;
    if (f && !f.contains(el)) covered.push(`"${name(el)}" is under "${name(f)}"`);
  }
  return {
    overflowPx: Math.max(0, document.documentElement.scrollWidth - vw),
    textLength: text.length,
    graphics: document.querySelectorAll('canvas, svg, img, video').length,
    covered: [...new Set(covered)].slice(0, 6),
    text: text.slice(0, 1500),
  };
});

// One generic step: press a start button if there is one, then give one answer.
async function tryStep(page) {
  const done = [];
  const click = async loc => { await loc.click({ timeout: 5000 }); await page.waitForTimeout(1500); };
  // Some modules open on a menu: pick the quiz, or else the first sub-card.
  const startRe = /^\W*(start|play|begin|let'?s|continue|go\b)/i;
  if (!await page.locator('button:visible:enabled', { hasText: startRe }).count() && !await page.locator('input:visible').count()) {
    let pick = page.locator('button:visible:enabled, [role=button]:visible, [class*=card]:visible', { hasText: /^\W*(test|quiz|practi[cs]e)\b/i }).first();
    if (!await pick.count()) pick = page.locator('button[class*=card]:visible:enabled, button[class*=tile]:visible:enabled, button[class*=mode]:visible:enabled, button[class*=level]:visible:enabled, div[class*=card][class*=choice]:visible').first();
    if (await pick.count()) {
      const label = (await pick.innerText()).replace(/\s+/g, ' ').trim().slice(0, 30);
      if (!NEVER_CLICK.test(label)) { await click(pick); done.push(`opened "${label}"`); }
    }
  }
  const start = page.locator('button:visible:enabled', { hasText: startRe }).first();
  if (await start.count()) {
    const label = (await start.innerText()).trim();
    if (!NEVER_CLICK.test(label)) { await click(start); done.push(`clicked "${label}"`); }
  }
  const input = page.locator('input:visible:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=color]):not([type=file]):not([type=search]), textarea:visible').first();
  if (await input.count() && await input.isEditable()) {
    await input.fill('1');
    await input.press('Enter');
    await page.waitForTimeout(1500);
    done.push('typed 1 and pressed Enter');
  } else {
    const option = page.locator('button[class*=option]:visible:enabled, button[class*=choice]:visible:enabled').first();
    if (await option.count()) {
      const label = (await option.innerText()).trim().slice(0, 30);
      if (!NEVER_CLICK.test(label)) { await click(option); done.push(`chose "${label}"`); }
    }
  }
  return done;
}

// A new context for every module, so that nothing one module stored can affect the next.
// (Routing requests turns the browser cache off, so reusing a context would save nothing.)
async function testModule(browser, viewport, tile, dir) {
  const context = await browser.newContext({ ...viewport, serviceWorkers: 'block' });
  const errors = [], failed = [], blocked = new Set();
  // Guest only: block writes to accounts, reports, rooms, saved progress and server-side code runs.
  await context.route('**/*', route => {
    const r = route.request();
    const p = new URL(r.url()).pathname;
    if (r.method() !== 'GET' && BLOCKED_WRITES.test(p)) { blocked.add(`${r.method()} ${p}`); return route.abort('blockedbyclient'); }
    return route.continue();
  });
  const page = await context.newPage();
  page.on('pageerror', e => errors.push('uncaught: ' + e.message.slice(0, 200)));
  // ERR_BLOCKED_BY_CLIENT is this script's own blocking, not a fault of the site.
  page.on('console', m => { if (m.type() === 'error' && !m.text().includes('ERR_BLOCKED_BY_CLIENT')) errors.push('console: ' + m.text().slice(0, 200)); });
  page.on('response', r => { if (r.status() >= 400) failed.push(`${r.status()} ${r.request().method()} ${r.url().slice(0, 140)}`); });
  page.on('dialog', d => d.dismiss());
  const res = { errors, failed, steps: [], status: 'tested' };
  try {
    await openList(page);
    const card = page.locator('button.menu-card').nth(tile.index);
    const found = (await card.innerText()).split('\n').filter(Boolean)[0]?.trim();
    if (found !== tile.name) throw new Error(`tile list changed: expected "${tile.name}", found "${found}"`);
    await card.click();
    await page.waitForTimeout(2500);
    res.url = page.url();
    if (res.url.endsWith('view=puzzles') && await card.isVisible()) throw new Error('clicking the tile did not open anything');
    res.open = await inspect(page);
    await page.screenshot({ path: path.join(dir, `${tile.slug}-1-open.jpg`), type: 'jpeg', quality: 60 });
    try { res.steps = await tryStep(page); }
    catch (e) { res.stepError = e.message.split('\n')[0]; }
    res.after = await inspect(page);
    await page.screenshot({ path: path.join(dir, `${tile.slug}-2-after.jpg`), type: 'jpeg', quality: 60 });
  } catch (e) {
    res.status = 'not tested';
    res.reason = e.message.split('\n')[0];
  }
  if (failed.some(f => f.startsWith('429'))) { res.status = 'not tested'; res.reason = 'server rate limit (429)'; }
  res.blocked = [...blocked];
  await context.close();
  return res;
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const results = { base: BASE, startedAt: new Date().toISOString(), modules: [] };

  const probe = await browser.newPage();
  await openList(probe);
  results.bundle = await probe.evaluate(() => [...document.scripts].map(s => s.src).filter(Boolean).map(s => s.split('/').pop()).join(', '));
  let tiles = await probe.locator('button.menu-card').evaluateAll(els => els.map((e, index) => ({ index, name: (e.innerText.split('\n').filter(Boolean)[0] || 'tile ' + index).trim() })));
  await probe.close();
  results.tileCount = tiles.length;
  tiles = tiles.map(t => ({ ...t, slug: String(t.index).padStart(2, '0') + '-' + slug(t.name) }));
  if (ONLY.length) tiles = tiles.filter(t => ONLY.some(o => t.name.toLowerCase().includes(o.toLowerCase())));
  if (LIMIT) tiles = tiles.slice(0, LIMIT);

  for (const vp of Object.keys(VIEWPORTS)) fs.mkdirSync(path.join(OUT, vp), { recursive: true });

  for (const tile of tiles) {
    const mod = { name: tile.name, slug: tile.slug, views: {} };
    if (SKIP.test(tile.name)) mod.skipped = 'needs other players or runs code on the server';
    else for (const vp of Object.keys(VIEWPORTS)) {
      mod.views[vp] = await testModule(browser, VIEWPORTS[vp], tile, path.join(OUT, vp));
      await new Promise(r => setTimeout(r, DELAY));
    }
    results.modules.push(mod);
    fs.writeFileSync(path.join(OUT, 'results.json'), JSON.stringify(results, null, 1));
    console.log(mod.name, mod.skipped ? 'SKIPPED' : Object.entries(mod.views).map(([v, r]) => `${v}:${r.status} e=${r.errors.length} f=${r.failed.length} o=${r.after?.overflowPx ?? '-'}`).join(' | '));
  }
  await browser.close();
  // Problems found are reported, not failed on. A run that could not test most modules is a failure.
  const views = results.modules.flatMap(m => Object.values(m.views));
  if (!views.length || views.filter(v => v.status === 'tested').length < views.length / 2) process.exitCode = 1;
  console.log('OUT=' + OUT);
})();
