// Browser smoke check. Needs playwright-core and a system Chrome (not repo deps):
//   NODE_PATH=/path/to/node_modules node scripts/check.js
const { chromium } = require('playwright-core');
const path = require('path');
const assert = require('assert');
const url = 'file://' + path.resolve(__dirname, '../index.html');

(async () => {
  const b = await chromium.launch({ channel: 'chrome' });
  const errors = [];
  const open = async (hash = '') => {
    const p = await b.newPage({ viewport: { width: 1000, height: 800 } });
    p.on('pageerror', e => errors.push(e.message));
    await p.goto(url + hash);
    return p;
  };

  let p = await open();
  // dialog: open, skip, close
  await p.click('[data-project="sn2"]');
  assert(await p.isVisible('#shipModal'), 'dialog opens');
  assert(p.url().endsWith('#project-sn2'), 'hash set while open');
  await p.click('#mSkip');
  assert(await p.isVisible('.m-live'), 'skip shows final state');
  assert.equal(await p.textContent('#mSr'), 'studynotion-v2 · server/src/middleware/auth.ts, project 1 of 2: live in production.', 'sr status');
  assert.equal(await p.$$eval('#mTerm span', e => e.length), 5, 'five terminal lines after skip');
  assert((await p.innerText('#mTerm')).includes('✅ live in production'), 'terminal final line');
  await p.keyboard.press('ArrowRight');
  assert(!p.url().endsWith('#project-sn2'), 'arrow key steps to the next project');
  await p.keyboard.press('Escape');
  assert(await p.isHidden('#shipModal'), 'Esc closes');
  assert(!p.url().includes('#project-'), 'hash cleared on close');

  // section anchors: one per id'd section, pointing at it
  const hrefs = await p.$$eval('h2 .h-anchor', as => as.map(a => a.getAttribute('href')));
  assert(hrefs.includes('#work') && hrefs.includes('#skills'), 'heading anchors exist: ' + hrefs);
  await p.focus('#work h2 .h-anchor');
  await p.waitForTimeout(400);
  assert.equal(await p.$eval('#work h2 .h-anchor', a => getComputedStyle(a).opacity), '1', 'anchor visible on focus');

  // theme toggle
  const before = await p.getAttribute('html', 'data-theme');
  await p.click('#themeBtn');
  assert.notEqual(await p.getAttribute('html', 'data-theme'), before, 'theme toggles');
  await p.close();

  // deep link
  p = await open('#project-sn2');
  assert(await p.isVisible('#shipModal'), 'deep link opens dialog');
  await p.close();

  assert.deepEqual(errors, [], 'no page errors');
  await b.close();
  console.log('all checks passed');
})().catch(e => { console.error(e.message); process.exit(1); });
