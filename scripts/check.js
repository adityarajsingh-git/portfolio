// Browser smoke check. Needs playwright-core and a system Chrome (not repo deps):
//   NODE_PATH=/path/to/node_modules node scripts/check.js
const { chromium } = require('playwright-core');
const path = require('path');
const assert = require('assert');
const fs = require('fs');
const url = 'file://' + path.resolve(__dirname, '../index.html');
// Sections are the top-level comments below; a failure reports the one it happened in.
let section = 'startup';
const sections = [];
const step = name => { section = name; sections.push(name); };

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
  step("dialog: open, skip, close");
  await p.click('[data-project="sn2"]');
  assert(await p.isVisible('#shipModal'), 'dialog opens');
  assert(p.url().endsWith('#project-sn2'), 'hash set while open');
  await p.click('#mSkip');
  assert(await p.isVisible('.m-live'), 'skip shows final state');
  assert.equal(await p.textContent('#mSr'), 'studynotion-v2 · server/src/middleware/auth.ts, project 1 of 2: live in production.', 'sr status');
  assert.equal(await p.$$eval('#mTerm span', e => e.length), 5, 'five terminal lines after skip');
  assert((await p.innerText('#mTerm')).includes('✅ live in production'), 'terminal final line');
  // replay restarts the animation; copy link puts a deep link on the clipboard
  step("replay restarts the animation; copy link puts a deep link on the clipb");
  assert(await p.isVisible('.m-hint'), 'dialog shows keyboard hint on desktop');
  await p.click('#mReplay');
  assert(!(await p.$eval('#mLive', e => e.classList.contains('show'))), 'replay clears the final state');
  assert(await p.isVisible('#mSkip'), 'replay shows Skip');
  await p.click('#mSkip');
  await p.evaluate(() => { window.__clip = null; navigator.clipboard.writeText = t => { window.__clip = t; return Promise.resolve(); }; });
  await p.click('#mCopy');
  assert((await p.evaluate(() => window.__clip)).endsWith('#project-sn2'), 'copied link ends with project hash');
  assert.equal(await p.textContent('#mCopy'), 'Link copied');
  assert.equal(await p.textContent('#mCopyStatus'), 'Project link copied');
  await p.evaluate(() => { navigator.clipboard.writeText = () => Promise.reject(new Error('no')); });
  await p.click('#mCopy');
  assert.equal(await p.textContent('#mCopy'), 'Copy failed');
  // swipe: left swipe on the pane goes to the next project
  step("swipe: left swipe on the pane goes to the next project");
  const swipeEv = (type, x) => p.evaluate(([type, x]) => {
    const t = new Touch({ identifier: 1, target: document.getElementById('mPane'), clientX: x, clientY: 300 });
    document.getElementById('mPane').dispatchEvent(new TouchEvent(type, { touches: type === 'touchend' ? [] : [t], changedTouches: [t], bubbles: true }));
  }, [type, x]);
  await swipeEv('touchstart', 400); await swipeEv('touchend', 200);
  assert(p.url().endsWith('#project-dm'), 'left swipe steps forward');
  await p.keyboard.press('ArrowLeft');
  assert(p.url().endsWith('#project-sn2'), 'arrow back');
  await p.keyboard.press('ArrowRight');
  assert(!p.url().endsWith('#project-sn2'), 'arrow key steps to the next project');
  await p.keyboard.press('Escape');
  assert(await p.isHidden('#shipModal'), 'Esc closes');
  assert(!p.url().includes('#project-'), 'hash cleared on close');

  // Back closes the dialog (one history entry per open), focus returns to the card, forward reopens
  step("Back closes the dialog (one history entry per open), focus returns to ");
  await p.focus('[data-project="sn2"]'); await p.keyboard.press('Enter');
  assert(await p.isVisible('#shipModal'), 'reopen via keyboard');
  await p.click('#mNext'); await p.click('#mPrev');
  await p.goBack();
  assert(await p.isHidden('#shipModal'), 'Back closes the dialog');
  assert(!p.url().includes('#project-'), 'Back clears the hash');
  assert.equal(await p.evaluate(() => document.activeElement.dataset.project), 'sn2', 'focus returns to card after Back');
  await p.goForward();
  assert(await p.isVisible('#shipModal'), 'Forward reopens');
  // closing with the button pops the entry it pushed, so Back leaves nothing stale
  step("closing with the button pops the entry it pushed, so Back leaves nothi");
  await p.click('#mClose');
  assert(await p.isHidden('#shipModal'));
  // swipe down from the top of the pane closes; not when scrolled
  step("swipe down from the top of the pane closes; not when scrolled");
  await p.click('[data-project="sn2"]');
  const touchY = (type, y) => p.evaluate(([type, y]) => {
    const t = new Touch({ identifier: 1, target: document.getElementById('mPane'), clientX: 300, clientY: y });
    document.getElementById('mPane').dispatchEvent(new TouchEvent(type, { touches: type === 'touchend' ? [] : [t], changedTouches: [t], bubbles: true }));
  }, [type, y]);
  await touchY('touchstart', 100); await touchY('touchend', 150);
  assert(await p.isVisible('#shipModal'), 'short drag does not close');
  await touchY('touchstart', 100); await touchY('touchend', 260);
  assert(await p.isHidden('#shipModal'), 'swipe down closes');
  // deep link load: Back leaves the page state alone (no pushed entry)
  step("deep link load: Back leaves the page state alone (no pushed entry)");
  const q = await open('#project-dm');
  assert(await q.isVisible('#shipModal'), 'deep link opens');
  await q.click('#mClose');
  assert(await q.isHidden('#shipModal') && !q.url().includes('#project-'), 'deep link closes via replaceState');
  await q.close(); await p.waitForTimeout(200);

  // section anchors: one per id'd section, pointing at it
  step("section anchors: one per id'd section, pointing at it");
  const hrefs = await p.$$eval('h2 .h-anchor', as => as.map(a => a.getAttribute('href')));
  assert(hrefs.includes('#work') && hrefs.includes('#skills'), 'heading anchors exist: ' + hrefs);
  await p.keyboard.press('Shift'); /* focus-visible needs a keyboard-modality last input */
  await p.focus('#work h2 .h-anchor');
  await p.waitForTimeout(400);
  assert.equal(await p.$eval('#work h2 .h-anchor', a => getComputedStyle(a).opacity), '1', 'anchor visible on focus');

  // clicking a heading anchor copies the full section link and shows feedback
  step("clicking a heading anchor copies the full section link and shows feedb");
  await p.evaluate(() => { window.__clip = null; navigator.clipboard.writeText = t => { window.__clip = t; return Promise.resolve(); }; });
  await p.click('#work h2 .h-anchor');
  assert((await p.evaluate(() => window.__clip)).endsWith('#work'), 'anchor click copies section link');
  assert.equal(await p.textContent('#work h2 .h-anchor'), '✓', 'anchor shows copied glyph');
  assert.equal(await p.textContent('body > [role=status].sr-only'), 'Section link copied');
  await p.evaluate(() => { navigator.clipboard.writeText = () => Promise.reject(new Error('no')); });
  await p.click('#skills h2 .h-anchor');
  assert.equal(await p.textContent('#skills h2 .h-anchor'), '!', 'anchor shows failure glyph');

  // theme toggle
  step("theme toggle");
  const before = await p.getAttribute('html', 'data-theme');
  await p.click('#themeBtn');
  assert.notEqual(await p.getAttribute('html', 'data-theme'), before, 'theme toggles');

  // pause animations: toggles html.still, stops the marquee, persists across reload
  step("pause animations: toggles html.still, stops the marquee, persists acro");
  assert.equal(await p.getAttribute('#motionBtn', 'aria-pressed'), 'false', 'motion button starts unpressed');
  assert.notEqual(await p.$eval('.mq-track', e => getComputedStyle(e).animationName), 'none', 'marquee runs');
  await p.click('#motionBtn');
  assert.equal(await p.getAttribute('#motionBtn', 'aria-pressed'), 'true', 'motion button pressed');
  assert.equal(await p.$eval('.mq-track', e => getComputedStyle(e).animationName), 'none', 'marquee stopped');
  assert.equal(await p.textContent('#typed'), 'web apps.', 'typed line static');
  await p.reload();
  assert(await p.$eval('html', e => e.classList.contains('still')), 'pause persists');
  assert.equal(await p.getAttribute('#motionBtn', 'aria-pressed'), 'true', 'pressed after reload');
  await p.click('#motionBtn');
  assert.notEqual(await p.$eval('.mq-track', e => getComputedStyle(e).animationName), 'none', 'marquee resumes');
  await p.close();
  // OS reduced motion: toggle hidden
  step("OS reduced motion: toggle hidden");
  const rp = await b.newPage({ reducedMotion: 'reduce' });
  await rp.goto(url);
  assert(!(await rp.isVisible('#motionBtn')), 'toggle hidden under prefers-reduced-motion');
  await rp.close();

  // skills filter: tabs, arrow keys, panel visibility
  step("skills filter: tabs, arrow keys, panel visibility");
  p = await open();
  const vis = () => p.$$eval('.sk-g', g => g.map(x => !x.hidden));
  assert.equal(await p.$$eval('.sk-tabs [role=tab]', t => t.length), 4, 'four skill tabs');
  assert.deepEqual(await vis(), [true, true, true], 'All shows every group');
  await p.click('#skTab2');
  assert.deepEqual(await vis(), [false, true, false], 'Backend tab shows one group');
  assert.equal(await p.getAttribute('#skTab2', 'aria-selected'), 'true');
  assert.equal(await p.getAttribute('#skPanel', 'aria-labelledby'), 'skTab2');
  await p.keyboard.press('ArrowRight');
  assert.deepEqual(await vis(), [false, false, true], 'ArrowRight selects next tab');
  assert.equal(await p.evaluate(() => document.activeElement.id), 'skTab3', 'focus follows');
  await p.keyboard.press('ArrowRight');
  assert.deepEqual(await vis(), [true, true, true], 'wraps to All');
  await p.keyboard.press('End');
  assert.equal(await p.evaluate(() => document.activeElement.id), 'skTab3', 'End');
  await p.keyboard.press('Home');
  assert.equal(await p.evaluate(() => document.activeElement.id), 'skTab0', 'Home');
  // filter choice is mirrored in the hash and restored from it
  step("filter choice is mirrored in the hash and restored from it");
  await p.click('#skTab2');
  assert(p.url().endsWith('#skills-backend'), 'tab click sets hash: ' + p.url());
  await p.keyboard.press('ArrowRight');
  assert(p.url().endsWith('#skills-delivery'), 'arrow key sets hash');
  await p.click('#skTab0');
  assert(p.url().endsWith('#skills'), 'All resets hash');
  // skills search: narrows chips, live count, empty state, Escape clears
  step("skills search: narrows chips, live count, empty state, Escape clears");
  await p.fill('.sk-q', 'react');
  assert.deepEqual(await vis(), [true, false, false], 'search hides empty groups');
  assert.equal(await p.textContent('.sk-note'), '2 skills match', 'search count');
  assert(p.url().endsWith('#skills?q=react'), 'search term is mirrored in the URL: ' + p.url());
  await p.click('#skTab2');
  assert(p.url().endsWith('#skills-backend?q=react'), 'tab and search share the URL: ' + p.url());
  await p.click('#skTab0');
  await p.fill('.sk-q', 'zzzz');
  assert((await p.textContent('.sk-note')).startsWith('No skills match'), 'search empty state');
  await p.keyboard.press('Escape');
  assert.equal(await p.inputValue('.sk-q'), '', 'Escape clears the search');
  assert(p.url().endsWith('#skills'), 'Escape resets the URL: ' + p.url());
  assert.deepEqual(await vis(), [true, true, true], 'clearing restores all groups');
  assert.equal(await p.textContent('.sk-note'), '', 'note cleared');
  const hp = await open('#skills-backend');
  assert.deepEqual(await hp.$$eval('.sk-g', g => g.map(x => !x.hidden)), [false, true, false], 'deep link selects Backend');
  assert.equal(await hp.getAttribute('#skTab2', 'aria-selected'), 'true');
  await hp.waitForTimeout(800);
  assert(await hp.evaluate(() => document.getElementById('skills').getBoundingClientRect().top < innerHeight / 2), 'deep link scrolls to skills');
  await hp.evaluate(() => { location.hash = '#skills-web'; });
  assert.deepEqual(await hp.$$eval('.sk-g', g => g.map(x => !x.hidden)), [true, false, false], 'hashchange selects Web');
  await hp.evaluate(() => { location.hash = '#skills-bogus'; });
  assert.deepEqual(await hp.$$eval('.sk-g', g => g.map(x => !x.hidden)), [true, false, false], 'unknown slug ignored');
  await hp.close();
  const qp = await open('#skills-backend?q=a%20%E2%9C%93%zz');
  assert.equal(await qp.$eval('.sk-q', e => e.value), '', 'malformed query is ignored');
  await qp.close();
  const sp = await open('#skills?q=redux');
  assert.equal(await sp.inputValue('.sk-q'), 'redux', 'q deep link fills the search');
  assert.equal(await sp.$$eval('#skPanel .chip:not([hidden])', c => c.length), 1, 'q deep link filters chips');
  await sp.evaluate(() => { location.hash = '#skills-web?q=react'; });
  assert.equal(await sp.inputValue('.sk-q'), 'react', 'hashchange sets the search');
  await sp.close();
  for (const w of [320, 360]) {
    await p.setViewportSize({ width: w, height: 800 });
    assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'no overflow at ' + w);
  }
  await p.close();
  // skills evidence: a chip lists the projects and roles that mention it and each entry jumps there
  step("skills evidence: a chip lists the projects and roles that mention it");
  const ep = await open('#skills');
  assert.equal(await ep.$$eval('#skPanel .chip', c => c.every(x => x.tagName === 'BUTTON' && x.getAttribute('aria-pressed') === 'false')), true, 'chips are toggle buttons');
  assert(await ep.isHidden('.sk-used'), 'panel hidden until a chip is chosen');
  await ep.click('#skPanel .chip:text-is("React")');
  assert.equal(await ep.getAttribute('#skPanel .chip:text-is("React")', 'aria-pressed'), 'true');
  let items = await ep.$$eval('.sk-used li', l => l.map(x => x.textContent));
  assert(items.some(t => t.startsWith('StudyNotion v2')) && items.some(t => t.startsWith('DualMind')) && items.some(t => t.includes('PB Health')), 'React evidence: ' + items);
  assert(!items.some(t => t.startsWith('Docprime App')), 'React must not match React Native');
  assert((await ep.textContent('.sk-note')).startsWith('React shows up in'), 'status announces count');
  await ep.click('#skPanel .chip:text-is("React Native")');
  items = await ep.$$eval('.sk-used li', l => l.map(x => x.textContent));
  assert(items.some(t => t.startsWith('Docprime App')) && !items.some(t => t.startsWith('DualMind')), 'React Native evidence: ' + items);
  assert.equal(await ep.$$eval('#skPanel .chip[aria-pressed="true"]', c => c.length), 1, 'one chip selected at a time');
  await ep.click('#skPanel .chip:text-is("Java")');
  items = await ep.$$eval('.sk-used li', l => l.map(x => x.textContent));
  assert(items.length && items.every(t => !t.startsWith('PB Health')), 'Java must not match JavaScript: ' + items);
  await ep.click('#skPanel .chip:text-is("Postman")');
  assert((await ep.textContent('.sk-used p')).startsWith('No project or role'), 'empty state');
  assert.equal(await ep.$$eval('.sk-used li', l => l.length), 0);
  // jump to a role and open a project from the list
  await ep.click('#skPanel .chip:text-is("Redux")');
  await ep.click('.sk-used li button');
  assert.equal(await ep.evaluate(() => document.activeElement.tagName + ':' + document.activeElement.closest('.xrow')?.querySelector('.org').textContent), 'H3:Policybazaar for Business', 'role jump focuses its heading');
  await ep.click('#skPanel .chip:text-is("DBeaver")'); // toggle off by clicking the selected chip
  await ep.click('#skPanel .chip:text-is("React")');
  await ep.click('.sk-used li:has-text("DualMind") button');
  assert(await ep.isVisible('#shipModal') && ep.url().endsWith('#project-dm'), 'project entry opens its dialog');
  await ep.keyboard.press('Escape');
  // clicking the selected chip closes the panel; a search that hides it closes the panel too
  await ep.click('#skPanel .chip:text-is("React")');
  assert(await ep.isHidden('.sk-used'), 'second click closes');
  await ep.click('#skPanel .chip:text-is("React")');
  await ep.fill('.sk-q', 'mongo');
  assert(await ep.isHidden('.sk-used'), 'hiding the chip closes the panel');
  assert.equal(await ep.$$eval('#skPanel .chip[aria-pressed="true"]', c => c.length), 0);
  await ep.close();
  // evidence v2: snippets, deep link selects the chip, keyboard walkthrough
  step("skills evidence: snippets, deep link selects the chip, keyboard walkthrough");
  const dp = await open('#skills?q=redux');
  assert.equal(await dp.getAttribute('#skPanel .chip:visible', 'aria-pressed'), 'true', 'exact skill in the hash selects its chip');
  assert(await dp.isVisible('.sk-used'), 'shared link shows the evidence panel');
  const snips = await dp.$$eval('.sk-used li', l => l.map(x => x.querySelector('.sk-snip')?.textContent || ''));
  assert(snips.length && snips.every(t => /redux/i.test(t) && t.length <= 120), 'every entry has a snippet that mentions the skill: ' + snips);
  const marks = await dp.$$eval('.sk-used .sk-snip', l => l.map(x => x.querySelector('mark')?.textContent.toLowerCase()));
  assert(marks.length && marks.every(t => t === 'redux'), 'snippet highlights the skill: ' + marks);
  const pt = await open('#skills?q=redu');
  assert.equal(await pt.$$eval('#skPanel .chip[aria-pressed="true"]', c => c.length), 0, 'partial term filters but selects nothing');
  assert(await pt.isHidden('.sk-used'));
  await pt.close();
  await dp.evaluate(() => { location.hash = '#skills-web?q=React'; });
  assert.equal(await dp.$$eval('#skPanel .chip[aria-pressed="true"]', c => c.map(x => x.textContent).join()), 'React', 'hashchange selects the chip');
  await dp.close();
  const kp = await open('#skills?q=redux');
  await kp.focus('.sk-q'); // the panel sits between the search box and the chips
  await kp.keyboard.press('Tab');
  assert.equal(await kp.evaluate(() => !!document.activeElement.closest('.sk-used')), true, 'Tab moves from the search box into the panel');
  await kp.keyboard.press('Enter');
  assert.equal(await kp.evaluate(() => document.activeElement.tagName), 'H3', 'Enter on an entry focuses the target heading');
  assert.equal(await kp.evaluate(() => document.activeElement.classList.contains('landed')), true, 'target heading flashes on landing');
  assert.notEqual(await kp.evaluate(() => getComputedStyle(document.activeElement).animationName), 'none', 'flash animates when motion is on');
  await kp.waitForFunction(() => !document.querySelector('.landed'), null, { timeout: 4000 });
  await kp.close();
  const lm = await b.newPage({ viewport: { width: 1000, height: 800 }, reducedMotion: 'reduce' });
  lm.on('pageerror', e => errors.push(e.message));
  await lm.goto(url + '#skills?q=redux');
  await lm.click('.sk-used li button, .sk-used li a');
  assert.equal(await lm.evaluate(() => { const e = document.querySelector('.landed'); return e && getComputedStyle(e).animationName; }), 'none', 'reduced motion: static tint, no animation');
  await lm.waitForFunction(() => !document.querySelector('.landed'), null, { timeout: 4000 });
  await lm.close();
  // no JS: tabs hidden, every group visible
  step("no JS: tabs hidden, every group visible");
  const nj = await b.newContext({ javaScriptEnabled: false }); const np = await nj.newPage();
  await np.goto(url);
  assert(!(await np.isVisible('.sk-tabs')), 'tabs hidden without JS');
  assert.equal(await np.$$eval('.sk-g', g => g.filter(x => x.offsetParent).length), 3, 'all groups visible without JS');
  await nj.close();

  // work filter: tech chips narrow the cards, count is announced, URL mirrors the choice, deep link works
  step("work filter: tech chips, count, URL hash, deep link, print shows all");
  const wp = await open();
  const shown = () => wp.$$eval('#work .card', c => c.filter(x => !x.hidden && x.offsetParent).map(x => x.querySelector('h3').textContent));
  assert.equal((await shown()).length, 4, 'all four cards at first');
  assert(!(await wp.$$eval('.wk-tabs button', bs => bs.some(x => /team of/i.test(x.textContent)))), 'team size is not a tech chip');
  await wp.click('.wk-tabs button:text-is("TypeScript")');
  assert.deepEqual(await shown(), ['DualMind'], 'TypeScript narrows to DualMind');
  assert.equal(await wp.getAttribute('.wk-tabs button:text-is("TypeScript")', 'aria-pressed'), 'true');
  assert.equal(await wp.textContent('.wk-note'), '1 project uses TypeScript.');
  assert.equal(await wp.evaluate(() => location.hash), '#work?tech=TypeScript');
  await wp.click('.wk-tabs button:text-is("TypeScript")');
  assert.equal((await shown()).length, 4, 'second click clears');
  assert.equal(await wp.textContent('.wk-note'), 'Showing all projects.');
  await wp.click('.wk-tabs button:text-is("React")'); await wp.click('.wk-tabs button:text-is("All")');
  assert.equal((await shown()).length, 4, 'All resets');
  await wp.evaluate(() => { location.hash = '#work?tech=nope'; });
  await wp.waitForFunction(() => document.querySelector('.wk-note').textContent.startsWith('No project uses'));
  assert.equal((await shown()).length, 0, 'unknown tech shows nothing, with the note');
  await wp.evaluate(() => { location.hash = '#work?tech=java'; });
  await wp.waitForFunction(() => document.querySelector('.wk-note').textContent.startsWith('1 project uses Java'));
  assert.deepEqual(await shown(), ['Docprime App'], 'deep link is case-insensitive');
  await wp.emulateMedia({ media: 'print' });
  assert.equal(await wp.$$eval('#work .card', c => c.filter(x => x.offsetParent).length), 4, 'print shows every card');
  assert(!(await wp.isVisible('.wk-tabs')), 'filter hidden in print');
  await wp.close();
  const wd = await open('#work?tech=React'); // deep link on load
  assert.deepEqual(await wd.$$eval('#work .card', c => c.filter(x => !x.hidden).map(x => x.querySelector('h3').textContent)), ['StudyNotion v2'], 'load-time deep link');
  await wd.close();
  const wj = await b.newContext({ javaScriptEnabled: false }); const wjp = await wj.newPage();
  await wjp.goto(url);
  assert.equal(await wjp.$$eval('#work .card', c => c.filter(x => x.offsetParent).length), 4, 'no JS: all cards, no chips');
  await wj.close();

  // experience: collapses on narrow screens (newest open), toggle announces state, print shows all bullets
  step("experience: collapses on narrow screens (newest open), toggle announce");
  p = await open();
  const lis = () => p.$$eval('.xrow ul', u => u.map(x => x.offsetParent !== null));
  assert(!(await p.isVisible('.x-tog')), 'no toggle on desktop');
  assert(!(await p.isVisible('.x-all')), 'no show-all on desktop');
  assert.deepEqual(await lis(), [true, true, true], 'all bullets visible on desktop');
  // timeline: one column with a dot per role at >=1100px, card grid below
  step("timeline: one column with a dot per role at >=1100px, card grid below");
  const xcols = () => p.$$eval('.xrow', r => new Set(r.map(x => Math.round(x.getBoundingClientRect().left))).size);
  await p.setViewportSize({ width: 1280, height: 800 });
  assert.equal(await xcols(), 1, 'experience is a single-column timeline at 1280');
  assert.equal(await p.$$eval('.xrow', r => r.filter(x => getComputedStyle(x, '::before').content !== 'none').length), 3, 'one timeline dot per role');
  assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'no overflow with timeline at 1280');
  await p.setViewportSize({ width: 1099, height: 800 });
  assert.equal(await p.$$eval('.xrow', r => r.filter(x => getComputedStyle(x, '::before').content !== 'none').length), 0, 'no timeline dots below 1100');
  await p.setViewportSize({ width: 360, height: 800 });
  assert.deepEqual(await lis(), [true, false, false], 'only newest entry open on mobile');
  const tog = p.locator('.xrow').nth(1).locator('.x-tog');
  assert.equal(await tog.getAttribute('aria-expanded'), 'false');
  await tog.click();
  assert.equal(await tog.getAttribute('aria-expanded'), 'true');
  assert.deepEqual(await lis(), [true, true, false], 'toggle expands entry');
  await tog.click();
  assert.deepEqual(await lis(), [true, false, false], 'toggle collapses entry');
  // show/hide all: label follows the per-entry state, hidden on desktop
  step("show/hide all: label follows the per-entry state, hidden on desktop");
  const xall = p.locator('.x-all');
  assert.equal((await xall.textContent()), 'Show all details');
  await xall.click();
  assert.deepEqual(await lis(), [true, true, true], 'show all opens every entry');
  assert.equal((await xall.textContent()), 'Hide all details');
  await p.locator('.xrow').nth(2).locator('.x-tog').click();
  assert.equal((await xall.textContent()), 'Show all details', 'label resets when one entry closes');
  await p.locator('.xrow').nth(2).locator('.x-tog').click();
  await xall.click();
  assert.deepEqual(await lis(), [false, false, false], 'hide all closes every entry');
  await xall.click(); await p.locator('.xrow').nth(1).locator('.x-tog').click(); await p.locator('.xrow').nth(2).locator('.x-tog').click();
  assert.deepEqual(await lis(), [true, false, false], 'back to newest-only');
  assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'no overflow with experience at 360');
  await p.emulateMedia({ media: 'print' });
  assert.deepEqual(await lis(), [true, true, true], 'print shows every bullet');
  assert(!(await p.isVisible('.x-tog')), 'print hides toggles');
  assert(!(await p.isVisible('.x-all')), 'print hides show-all');
  await p.close();
  const nj2 = await b.newContext({ javaScriptEnabled: false, viewport: { width: 360, height: 800 } }); const np2 = await nj2.newPage();
  await np2.goto(url);
  assert.equal(await np2.$$eval('.xrow ul', u => u.filter(x => x.offsetParent).length), 3, 'no JS: all bullets visible on mobile');
  await nj2.close();

  // contact topics: chips pre-fill the mailto, a second click clears it
  step("contact topics: chips pre-fill the mailto, a second click clears it");
  const tpc = await open();
  const href = () => tpc.getAttribute('a.mail', 'href');
  const plain = await href();
  assert(await tpc.isVisible('#topics'), 'topic chips visible with JS');
  await tpc.click('#topics button:nth-child(1)');
  assert((await href()).includes('subject=Role%20at%20your%20company&body=Hi%20Adityaraj'), 'topic sets subject and body');
  assert.equal(await tpc.getAttribute('#topics button:nth-child(1)', 'aria-pressed'), 'true');
  await tpc.click('#topics button:nth-child(2)');
  assert(decodeURIComponent(await href()).includes('Side project idea'), 'switching topic replaces subject');
  assert.equal(await tpc.getAttribute('#topics button:nth-child(1)', 'aria-pressed'), 'false');
  await tpc.click('#topics button:nth-child(2)');
  assert.equal(await href(), plain, 'toggling off restores the plain mailto');
  assert(tpc.url().endsWith('#contact'), 'toggling off clears the topic hash');
  // choice survives reload (hash) and a fresh visit without hash (sessionStorage); a hash link wins; bad slug is ignored
  step("choice survives reload (hash) and a fresh visit without hash (sessionS");
  await tpc.click('#topics button:nth-child(3)');
  assert(tpc.url().endsWith('#contact-chat'), 'topic click sets hash');
  await tpc.reload();
  assert.equal(await tpc.getAttribute('#topics button:nth-child(3)', 'aria-pressed'), 'true', 'topic restored from hash after reload');
  await tpc.goto(url);
  assert.equal(await tpc.getAttribute('#topics button:nth-child(3)', 'aria-pressed'), 'true', 'topic restored from sessionStorage');
  assert(decodeURIComponent(await href()).includes('Saying hi'), 'restored topic pre-fills mailto');
  await tpc.goto(url + '#contact-roles'); await tpc.reload();
  assert.equal(await tpc.getAttribute('#topics button:nth-child(1)', 'aria-pressed'), 'true', 'hash link wins over stored topic');
  await tpc.evaluate(() => { location.hash = '#contact-bogus'; });
  assert.equal(await tpc.getAttribute('#topics button:nth-child(1)', 'aria-pressed'), 'true', 'unknown topic slug ignored');
  await tpc.close();

  // no JS: contact section still offers the mailto link, copy button stays hidden
  step("no JS: contact section still offers the mailto link, copy button stays");
  const nj3 = await b.newContext({ javaScriptEnabled: false }); const np3 = await nj3.newPage();
  await np3.goto(url);
  assert(await np3.isVisible('a.mail[href^="mailto:"]'), 'no JS: mailto link visible');
  assert(!(await np3.isVisible('#copyMail')), 'no JS: copy button hidden');
  assert(!(await np3.isVisible('#topics')), 'no JS: topic chips hidden');
  await nj3.close();

  // light theme: no horizontal overflow at common widths; screenshots land in /tmp for eyeballing
  step("light theme: no horizontal overflow at common widths; screenshots land");
  for (const w of [360, 768, 1280]) {
    const lc = await b.newContext({ viewport: { width: w, height: 800 }, colorScheme: 'light' }); const lp = await lc.newPage();
    await lp.goto(url);
    await lp.evaluate(() => { document.documentElement.dataset.theme = 'light'; });
    assert(await lp.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'light theme: no overflow at ' + w);
    await lp.screenshot({ path: `/tmp/portfolio-light-${w}.png`, fullPage: true });
    await lc.close();
  }

  // print: page count (A4) stays within three pages
  step("print: page count (A4) stays within three pages");
  p = await open();
  await p.emulateMedia({ media: 'print' });
  const pdf = await p.pdf({ format: 'A4' });
  const pages = (pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) || []).length;
  console.log('print pages:', pages);
  assert(pages <= 3, 'print fits three pages, got ' + pages);
  await p.close();


  // accessibility audit per theme: WCAG AA text contrast, visible focus ring, 24px targets (360px)
  step("accessibility audit per theme: WCAG AA text contrast, visible focus ri");
  // Skips text on gradient backgrounds (measured separately below), the blinking "_" and hidden "#" anchors.
  step("Skips text on gradient backgrounds (measured separately below), the bl");
  const contrast = () => {
    const parse = c => { const m = c.match(/[\d.]+/g).map(Number); return { r: m[0], g: m[1], b: m[2], a: m.length > 3 ? m[3] : 1 }; };
    const over = (f, k) => ({ r: f.r * f.a + k.r * (1 - f.a), g: f.g * f.a + k.g * (1 - f.a), b: f.b * f.a + k.b * (1 - f.a), a: 1 });
    const lum = c => { const t = v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }; return .2126 * t(c.r) + .7152 * t(c.g) + .0722 * t(c.b); };
    const bgOf = el => {
      const layers = [];
      for (let e = el; e; e = e.parentElement) {
        const cs = getComputedStyle(e);
        if (cs.backgroundImage !== 'none') return null;
        const bg = parse(cs.backgroundColor);
        if (bg.a > 0) layers.push(bg);
        if (bg.a === 1) break;
      }
      return layers.reduceRight((acc, l) => over(l, acc), { r: 0, g: 0, b: 0, a: 1 });
    };
    const out = [], seen = new Set(), w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n; (n = w.nextNode());) {
      const el = n.parentElement;
      if (!n.textContent.trim() || seen.has(el)) continue;
      seen.add(el);
      if (el.closest('[aria-hidden="true"],[hidden],.sr-only,.lc,.h-anchor,.m-pane')) continue;
      const cs = getComputedStyle(el), r = el.getBoundingClientRect();
      if (cs.visibility === 'hidden' || !r.width || !r.height) continue;
      const bg = bgOf(el); if (!bg) continue;
      let op = 1; for (let e = el; e; e = e.parentElement) op *= +getComputedStyle(e).opacity;
      const fg = parse(cs.color); fg.a *= op;
      const f = over(fg, bg), L1 = lum(f), L2 = lum(bg), ratio = (Math.max(L1, L2) + .05) / (Math.min(L1, L2) + .05);
      const size = parseFloat(cs.fontSize), need = size >= 24 || (size >= 18.66 && +cs.fontWeight >= 700) ? 3 : 4.5;
      if (ratio < need) out.push(`${el.tagName}.${el.className} "${n.textContent.trim().slice(0, 24)}" ${ratio.toFixed(2)}<${need}`);
    }
    return out;
  };
  // text on gradient/glass backgrounds: collect text rects, hide all text, screenshot, sample the pixels
  step("text on gradient/glass backgrounds: collect text rects, hide all text,");
  // under each rect and take the worst contrast. Gradient-clipped text is measured against each gradient stop.
  step("under each rect and take the worst contrast. Gradient-clipped text is ");
  const gradientText = () => {
    const parse = c => { const m = c.match(/[\d.]+/g).map(Number); return { r: m[0], g: m[1], b: m[2], a: m.length > 3 ? m[3] : 1 }; };
    const items = [], w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n; (n = w.nextNode());) {
      const el = n.parentElement;
      if (!n.textContent.trim()) continue;
      if (el.closest('[aria-hidden="true"],[hidden],.sr-only,.lc,.h-anchor,.m-pane,.x-closed ul')) continue;
      const cs = getComputedStyle(el);
      if (cs.visibility === 'hidden' || cs.color === 'rgba(0, 0, 0, 0)') continue;
      const clipped = cs.webkitTextFillColor === 'rgba(0, 0, 0, 0)';
      if (clipped && cs.backgroundImage === 'none') continue;
      if (clipped) el.setAttribute('data-clip', '');
      let gradient = false, op = 1;
      for (let e = el; e; e = e.parentElement) {
        const c = getComputedStyle(e); op *= +c.opacity;
        if (!gradient && c.backgroundImage !== 'none') gradient = true;
        if (!gradient && parseFloat((c.backgroundColor.match(/[\d.]+/g) || [])[3] ?? 1) === 1) break;
      }
      if (!gradient) continue;
      const range = document.createRange(); range.selectNodeContents(n);
      const rects = [...range.getClientRects()].filter(r => r.width > 1 && r.height > 1)
        .map(r => [r.left + scrollX, r.top + scrollY, r.width, r.height]);
      if (!rects.length) continue;
      const fgs = clipped ? cs.backgroundImage.match(/rgba?\([^)]*\)/g).map(parse) : [parse(cs.color)];
      fgs.forEach(f => { f.a *= op; });
      const size = parseFloat(cs.fontSize), need = size >= 24 || (size >= 18.66 && +cs.fontWeight >= 700) ? 3 : 4.5;
      items.push({ name: `${el.tagName}.${el.className} "${n.textContent.trim().slice(0, 24)}"`, fgs, rects, need });
    }
    return items;
  };
  const sample = async ({ png, items }) => {
    const img = new Image(); img.src = 'data:image/png;base64,' + png; await img.decode();
    const cv = document.createElement('canvas'); cv.width = img.width; cv.height = img.height;
    const cx = cv.getContext('2d', { willReadFrequently: true }); cx.drawImage(img, 0, 0);
    const lum = (r, g, b) => { const t = v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }; return .2126 * t(r) + .7152 * t(g) + .0722 * t(b); };
    const out = [];
    for (const it of items) {
      let worst = 99;
      for (const [x, y, w, h] of it.rects) {
        const X = Math.max(0, Math.floor(x)), Y = Math.max(0, Math.floor(y)), W = Math.min(img.width - X, Math.ceil(w)), H = Math.min(img.height - Y, Math.ceil(h));
        if (W <= 0 || H <= 0) continue;
        const d = cx.getImageData(X, Y, W, H).data;
        for (const fg of it.fgs) for (let i = 0; i < d.length; i += 4) {
          const a = fg.a, L1 = lum(fg.r * a + d[i] * (1 - a), fg.g * a + d[i + 1] * (1 - a), fg.b * a + d[i + 2] * (1 - a)), L2 = lum(d[i], d[i + 1], d[i + 2]);
          worst = Math.min(worst, (Math.max(L1, L2) + .05) / (Math.min(L1, L2) + .05));
        }
      }
      if (worst < it.need) out.push(`${it.name} ${worst.toFixed(2)}<${it.need}`);
    }
    return out;
  };
  for (const [w, theme] of [[1000, 'dark'], [1000, 'light'], [360, 'dark'], [360, 'light']]) {
    const ac = await b.newContext({ viewport: { width: w, height: 800 }, reducedMotion: 'reduce' }); const ap = await ac.newPage();
    await ap.goto(url);
    await ap.evaluate(t => { document.documentElement.dataset.theme = t; }, theme);
    await ap.addStyleTag({ content: '*{transition:none!important}.reveal{opacity:1!important;transform:none!important}' });
    { const bad = await ap.evaluate(contrast); assert.equal(bad.length, 0, `contrast AA failures (${theme}, ${w}px):\n  ` + bad.join('\n  ')); }
    {
      const items = await ap.evaluate(gradientText);
      await ap.addStyleTag({ content: '*,*::before,*::after{color:transparent!important;-webkit-text-fill-color:transparent!important;text-shadow:none!important;caret-color:transparent!important}[data-clip]{background:none!important}nav{visibility:hidden!important}' });
      const png = (await ap.screenshot({ fullPage: true })).toString('base64');
      assert(items.length > 50, 'gradient text collected: ' + items.length);
      const bad = await ap.evaluate(sample, { png, items });
      assert.equal(bad.length, 0, `gradient-background contrast failures (${theme}, ${w}px):\n  ` + bad.join('\n  '));
    }
    const noRing = [];
    for (let i = 0; i < 80; i++) {
      await ap.keyboard.press('Tab');
      const r = await ap.evaluate(() => { const e = document.activeElement; if (e === document.body) return null; const c = getComputedStyle(e); return (c.outlineStyle === 'none' || !parseFloat(c.outlineWidth)) && c.boxShadow === 'none' ? e.tagName + '.' + e.className : null; });
      if (r) noRing.push(r);
    }
    assert.deepEqual(noRing, [], `focus ring missing (${theme}, ${w}px)`);
    if (w === 360) {
      const small = await ap.evaluate(() => [...document.querySelectorAll('a[href],button,[role="button"]')]
        .filter(e => e.offsetParent !== null && !e.closest('[hidden]') && !e.matches('.skip') && !e.closest('p'))
        .map(e => [e, e.getBoundingClientRect()]).filter(([, r]) => r.width && (r.width < 24 || r.height < 24))
        .map(([e, r]) => `${e.tagName}.${e.className} ${Math.round(r.width)}x${Math.round(r.height)}`));
      assert.deepEqual(small, [], `targets under 24px (${theme})`);
    }
    await ac.close();
  }

  // share metadata and structured data
  step("share metadata and structured data");
  p = await open();
  for (const s of ['meta[property="og:title"]', 'meta[property="og:description"]', 'meta[name="twitter:card"]'])
    assert(await p.$eval(s, e => e.content.length > 0), s + ' present');
  const ld = await p.$eval('script[type="application/ld+json"]', e => JSON.parse(e.textContent));
  assert.equal(ld['@type'], 'Person'); assert(ld.sameAs.length >= 2, 'JSON-LD sameAs');
  await p.close();

  // forced colors: bordered controls, selected tab and focus ring stay distinguishable
  step("forced colors: bordered controls, selected tab and focus ring stay dis");
  const fc = await b.newContext({ forcedColors: 'active', viewport: { width: 1000, height: 800 } }); const fp = await fc.newPage();
  await fp.goto(url);
  const bad = await fp.evaluate(() => [...document.querySelectorAll('.card,.btn,.sk-tabs button,.chip')]
    .filter(e => e.offsetParent && getComputedStyle(e).borderTopStyle === 'none').map(e => e.className));
  assert.deepEqual(bad, [], 'forced colors: controls have borders');
  await fp.keyboard.press('Tab'); await fp.keyboard.press('Tab');
  assert(await fp.evaluate(() => parseFloat(getComputedStyle(document.activeElement).outlineWidth) >= 2), 'forced colors: focus ring');
  await fc.close();

  // text spacing (WCAG 1.4.12) at 320px: nothing clipped horizontally, no overflow
  step("text spacing (WCAG 1.4.12) at 320px: nothing clipped horizontally, no ");
  const ts = await b.newContext({ viewport: { width: 320, height: 800 } }); const tp = await ts.newPage();
  await tp.goto(url);
  await tp.addStyleTag({ content: '*{line-height:1.5!important;letter-spacing:.12em!important;word-spacing:.16em!important}p{margin-bottom:2em!important}.reveal{opacity:1!important;transform:none!important}' });
  assert(await tp.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'text spacing: no horizontal overflow at 320');
  const clipped = await tp.evaluate(() => [...document.querySelectorAll('h1,h2,h3,p,li,.btn,.chip')]
    .filter(e => e.offsetParent && !e.closest('[aria-hidden="true"]') && e.getBoundingClientRect().right > innerWidth + 1)
    .map(e => e.tagName + '.' + e.className));
  assert.deepEqual(clipped, [], 'text spacing: no text past the viewport');
  await ts.close();

  // Google Fonts blocked: page still renders, no page errors, nothing but the font requests fail
  step("Google Fonts blocked: page still renders, no page errors, nothing but ");
  const fb = await b.newContext({ viewport: { width: 1000, height: 800 } }); const fbp = await fb.newPage();
  const failed = [], consoleErrs = [];
  fbp.on('pageerror', e => consoleErrs.push(e.message));
  fbp.on('requestfailed', r => failed.push(r.url()));
  await fbp.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  await fbp.goto(url);
  await fbp.waitForTimeout(500);
  assert(await fbp.isVisible('h1'), 'fonts blocked: hero renders');
  assert(await fbp.$eval('h1', e => getComputedStyle(e).fontFamily.includes('system-ui')), 'fonts blocked: fallback stack present');
  assert.deepEqual(failed.filter(u => !/fonts\.(googleapis|gstatic)\.com/.test(u)), [], 'only font requests fail');
  assert.deepEqual(consoleErrs, [], 'fonts blocked: no page errors');
  await fb.close();

  // content-visibility:auto sections: anchor jumps land under the sticky nav and scroll-spy follows
  step("content-visibility:auto sections: anchor jumps land under the sticky n");
  for (const w of [360, 1000, 1280]) {
    const cp = await b.newPage({ viewport: { width: w, height: 800 } });
    await cp.goto(url);
    assert(await cp.$eval('#skills', e => getComputedStyle(e).contentVisibility === 'auto'), 'content-visibility is on');
    for (const id of ['contact', 'skills', 'experience', 'work']) {
      await cp.evaluate(i => document.getElementById(i).scrollIntoView(), id);
      await cp.waitForTimeout(2000); // smooth scroll
      const [top, active] = await cp.evaluate(i => [document.getElementById(i).getBoundingClientRect().top, document.querySelector('#navLinks a.active')?.getAttribute('href')], id);
      assert(top >= 0 && top <= (id === 'contact' ? 250 : 80), `anchor #${id} at ${w}px lands at ${Math.round(top)}`);
      assert.equal(active, '#' + id, `scroll-spy after jump to #${id} at ${w}px`);
    }
    await cp.close();
  }

  // back to top, shortcuts dialog, heading focus on anchor jumps, footer date
  step("back to top, shortcuts dialog, heading focus on anchor jumps, footer d");
  {
    const kp = await open();
    assert(await kp.$eval('#toTop', e => e.hidden), 'back-to-top hidden on the hero');
    await kp.evaluate(() => scrollTo(0, 2500)); await kp.waitForTimeout(300);
    assert(!(await kp.$eval('#toTop', e => e.hidden)), 'back-to-top shows after the hero');
    await kp.click('#toTop'); await kp.waitForTimeout(1500);
    assert.equal(await kp.evaluate(() => scrollY), 0, 'back-to-top scrolls to top');
    assert.equal(await kp.evaluate(() => document.activeElement.className), 'logo', 'focus moves to the logo');
    await kp.click('#navLinks a[href="#skills"]');
    await kp.waitForFunction(() => document.activeElement.tagName === 'H2', null, { timeout: 3000 }).catch(() => {});
    assert.equal(await kp.evaluate(() => (document.activeElement.closest('section') || {}).id + document.activeElement.tagName), 'skillsH2', 'nav jump focuses the section heading');
    const th = await kp.getAttribute('html', 'data-theme');
    await kp.keyboard.press('t');
    assert.notEqual(await kp.getAttribute('html', 'data-theme'), th, 't toggles theme');
    await kp.keyboard.press('Shift+?');
    assert(await kp.$eval('#keys', e => e.open), '? opens shortcuts');
    await kp.keyboard.press('t');
    assert.notEqual(await kp.getAttribute('html', 'data-theme'), th, 't ignored while dialog open (theme stays flipped once)');
    await kp.keyboard.press('Escape');
    assert(!(await kp.$eval('#keys', e => e.open)), 'Esc closes shortcuts');
    await kp.click('#keysBtn');
    assert(await kp.$eval('#keys', e => e.open), 'footer button opens shortcuts');
    await kp.click('#keysX');
    assert.equal(await kp.evaluate(() => document.activeElement.id), 'keysBtn', 'focus returns to the footer button');
    await kp.click('[data-project="sn2"]');
    await kp.keyboard.press('Shift+?');
    assert(!(await kp.$eval('#keys', e => e.open)), '? ignored while the project dialog is open');
    await kp.keyboard.press('Control+k');
    assert(!(await kp.$eval('#pal', e => e.open)), 'Ctrl+K ignored while the project dialog is open');
    await kp.keyboard.press('Escape'); await kp.waitForTimeout(300);
    // command palette
    await kp.keyboard.press('Control+k');
    assert(await kp.$eval('#pal', e => e.open), 'Ctrl+K opens the palette');
    assert.equal(await kp.evaluate(() => document.activeElement.id), 'palIn', 'palette input is focused');
    assert(await kp.$$eval('#palList [role=option]', e => e.length) >= 8, 'palette lists commands');
    await kp.keyboard.type('zzzz');
    assert(!(await kp.$eval('#palNone', e => e.hidden)), 'empty state shows for no matches');
    await kp.keyboard.press('Enter');
    assert(await kp.$eval('#pal', e => e.open), 'Enter with no matches does nothing');
    await kp.fill('#palIn', 'theme');
    assert.equal(await kp.$$eval('#palList [role=option]', e => e.length), 1, 'filter narrows the list');
    assert.equal(await kp.textContent('#palSt'), '1 command', 'count announced');
    const th2 = await kp.getAttribute('html', 'data-theme');
    await kp.keyboard.press('Enter');
    assert(!(await kp.$eval('#pal', e => e.open)), 'Enter closes the palette');
    assert.notEqual(await kp.getAttribute('html', 'data-theme'), th2, 'theme command runs');
    await kp.keyboard.press('Control+k');
    assert.match(await kp.textContent('#palList [role=option]:first-child'), /theme.*recent/i, 'last-used command listed first');
    await kp.fill('#palIn', 'project');
    await kp.keyboard.press('ArrowDown'); await kp.keyboard.press('Enter');
    assert(await kp.isVisible('#shipModal'), 'palette opens a project');
    assert(kp.url().endsWith('#project-dm'), 'ArrowDown picked the second project');
    await kp.keyboard.press('Escape'); await kp.waitForTimeout(300);
    await kp.keyboard.press('Control+k');
    await kp.fill('#palIn', 'skills');
    await kp.keyboard.press('Enter'); await kp.waitForTimeout(600);
    assert.equal(await kp.evaluate(() => (document.activeElement.closest('section') || {}).id + document.activeElement.tagName), 'skillsH2', 'section command focuses the heading');
    await kp.keyboard.press('Control+k'); await kp.keyboard.press('Escape');
    assert(!(await kp.$eval('#pal', e => e.open)), 'Esc closes the palette');
    // file:// has no Last-Modified, so the date stays hidden
    // Chrome reports the file's mtime for file://, so the date shows unless the file was touched in the last minute
    const fresh = Date.now() - fs.statSync(path.resolve(__dirname, '../index.html')).mtimeMs < 60000;
    assert.equal(await kp.$eval('#upd', e => e.hidden), fresh, 'footer date follows the last-modified age');
    await kp.close();
  }

  // hero roles: data-driven, stable sr label, hover pauses typing
  step("hero roles: data-driven, stable sr label, hover pauses typing");
  {
    const hp = await open();
    assert.equal(await hp.$eval('#typed', e => e.getAttribute('aria-hidden')), 'true', 'typed text hidden from AT');
    assert((await hp.$eval('#typeline .sr-only', e => e.textContent)).includes('REST APIs'), 'sr label lists roles');
    assert.equal(await hp.$eval('#typeline', e => JSON.parse(e.dataset.roles).length), 4, 'roles from data attribute');
    assert.equal(await hp.$eval('#mCode', e => e.translate + e.dir), 'falseltr', 'code sample not translated, ltr');
    await hp.hover('#typeline');
    const t1 = await hp.textContent('#typed'); await hp.waitForTimeout(2800);
    assert.equal(await hp.textContent('#typed'), t1, 'typing paused while hovering');
    await hp.mouse.move(5, 5); await hp.waitForTimeout(2800);
    assert.notEqual(await hp.textContent('#typed'), t1, 'typing resumes after hover ends');
    await hp.close();
  }

  // 200% zoom equivalent (640px viewport, 2x text): no horizontal overflow, no text past the viewport
  step("200% zoom equivalent (640px viewport, 2x text): no horizontal overflow");
  {
    const zc = await b.newContext({ viewport: { width: 640, height: 800 } }); const zp = await zc.newPage();
    await zp.goto(url);
    await zp.addStyleTag({ content: 'html{font-size:200%!important}.reveal{opacity:1!important;transform:none!important}' });
    assert(await zp.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'zoom 200%: no horizontal overflow');
    const out = await zp.evaluate(() => [...document.querySelectorAll('h1,h2,h3,p,li,.btn,.chip')]
      .filter(e => e.offsetParent && !e.closest('[aria-hidden="true"]') && e.getBoundingClientRect().right > innerWidth + 1)
      .map(e => e.tagName + '.' + e.className));
    assert.deepEqual(out, [], 'zoom 200%: no text past the viewport');
    await zc.close();
  }

  // skills search highlights the matched text and keeps labels intact
  step("skills search highlights the matched text and keeps labels intact");
  {
    const sp = await open('#skills');
    await sp.fill('.sk-q', 'rea');
    const marks = await sp.$$eval('.chip:not([hidden]) mark', m => m.map(x => x.textContent.toLowerCase()));
    assert(marks.length > 0 && marks.every(x => x === 'rea'), 'matched text wrapped in mark');
    assert(await sp.$$eval('.chip:not([hidden])', c => c.every(x => x.textContent.toLowerCase().includes('rea'))), 'labels unchanged by highlight');
    await sp.fill('.sk-q', 'react');
    assert(await sp.$$eval('.chip:not([hidden]) mark', m => m.every(x => x.textContent.toLowerCase() === 'react')), 'highlight follows the query');
    await sp.fill('.sk-q', '');
    assert.equal(await sp.$$eval('.chip mark', m => m.length), 0, 'clearing the query removes highlights');
    await sp.close();
  }

  // integrity: in-page links resolve, new-tab links are safe and announced, ids unique, resume label matches the file
  step("integrity: links, ids, new-tab links, resume size label");
  p = await open();
  const linkBad = await p.evaluate(() => {
    const out = [];
    document.querySelectorAll('a[href^="#"]').forEach(a => {
      const id = a.getAttribute('href').slice(1);
      if (id && !document.getElementById(id)) out.push('dangling ' + a.getAttribute('href'));
    });
    const seen = new Set();
    document.querySelectorAll('[id]').forEach(e => { if (seen.has(e.id)) out.push('duplicate id ' + e.id); seen.add(e.id); });
    document.querySelectorAll('a[target=_blank]').forEach(a => {
      if (!/noopener/.test(a.rel)) out.push('no noopener: ' + a.href);
      if (!/opens in new tab/.test(a.textContent)) out.push('not announced: ' + a.href);
    });
    document.querySelectorAll('img').forEach(i => { if (!i.hasAttribute('alt')) out.push('img without alt: ' + i.src); });
    return out;
  });
  assert.deepEqual(linkBad, [], 'link/id integrity');
  const label = await p.$eval('a[download] small', e => e.textContent);
  const kb = Math.round(fs.statSync(path.resolve(__dirname, '../resume.pdf')).size / 1024);
  assert.equal(label, `(PDF, ${kb} KB)`, 'resume label matches resume.pdf size');
  await p.close();

  // palette: every command does what its label says
  step("palette: every command does what its label says");
  p = await open();
  await p.context().grantPermissions(['clipboard-read', 'clipboard-write']).catch(() => {});
  const labels = async () => { await p.keyboard.press('Control+k'); return p.$$eval('#palList [role=option]', o => o.map(x => x.firstChild.textContent)); };
  const all = await labels();
  await p.keyboard.press('Escape');
  assert(all.length >= 8, 'palette lists commands: ' + all.length);
  for (const l of all) {
    await p.keyboard.press('Control+k');
    await p.fill('#palIn', l);
    if (l.includes('résumé')) {
      // a real download is not observable over file://; assert the click lands on the résumé link instead
      await p.evaluate(() => document.querySelector('a[download]').addEventListener('click', e => { e.preventDefault(); window.__dl = e.currentTarget.getAttribute('href'); }));
      await p.keyboard.press('Enter');
      assert.equal(await p.evaluate(() => window.__dl), 'resume.pdf', l);
      continue;
    }
    await p.keyboard.press('Enter');
    assert(!(await p.$eval('#pal', e => e.open)), 'palette closes after: ' + l);
    if (l.startsWith('Open project')) { assert(await p.isVisible('#shipModal'), l); await p.click('#mClose'); }
    else if (l.startsWith('Go to')) {
      await p.waitForFunction(() => location.hash.length > 1);
      const id = (await p.evaluate(() => location.hash)).slice(1);
      assert(await p.evaluate(i => !!document.getElementById(i), id), l + ' targets an existing section');
    }
    else if (l.includes('theme')) { assert(await p.evaluate(() => !!document.documentElement.dataset.theme), l); }
    else if (l.includes('shortcuts')) { assert(await p.$eval('#keys', e => e.open), l); await p.keyboard.press('Escape'); }
    else if (l.startsWith('Copy')) { await p.waitForFunction(() => /Copied|failed/.test(document.getElementById('copyStatus').textContent + document.getElementById('copyMail').textContent)); }
  }
  await p.close();

  // palette: skills and roles are searchable
  step("experience filter by skill and palette Tech for non-clickable cards");
  const xfp = await open();
  const xshown = () => xfp.$$eval('.xrow', r => r.filter(x => !x.hidden).map(x => x.querySelector('.org').textContent));
  assert.equal((await xshown()).length, 3, 'all roles at first');
  await xfp.selectOption('#xfSel', 'TypeScript');
  const xts = await xshown();
  assert(xts.length >= 1 && xts.length < 3, 'TypeScript narrows the roles: ' + xts);
  assert.match(await xfp.textContent('#experience .wk-note'), /^\d roles? mentions? TypeScript\.$/);
  assert.equal(await xfp.evaluate(() => location.hash), '#experience?skill=TypeScript');
  await xfp.selectOption('#xfSel', '');
  assert.equal((await xshown()).length, 3, 'All skills resets');
  await xfp.evaluate(() => { location.hash = '#experience?skill=nope'; });
  await xfp.waitForFunction(() => document.querySelector('#experience .wk-note').textContent.startsWith('No role mentions'));
  assert.equal((await xshown()).length, 0, 'unknown skill shows the empty-state note');
  await xfp.evaluate(() => { location.hash = '#experience?skill=typescript'; });
  await xfp.waitForFunction(() => document.querySelector('#xfSel').value === 'TypeScript');
  assert.deepEqual(await xshown(), xts, 'deep link is case-insensitive');
  await xfp.emulateMedia({ media: 'print' });
  assert.equal(await xfp.$$eval('.xrow', r => r.filter(x => x.offsetParent).length), 3, 'print shows every role');
  assert(!(await xfp.isVisible('#xfSel')), 'experience filter hidden in print');
  await xfp.close();
  const xd = await open('#experience?skill=React'); // deep link on load
  assert.equal(await xd.inputValue('#xfSel'), 'React', 'load-time deep link selects the skill');
  await xd.close();
  // a confidential card has no dialog: its Tech result scrolls to the card even when the work filter hides it
  const ntp = await open('#work?tech=React');
  const nonLaunch = await ntp.$eval('#work .card:not(.launch) .stack', e => e.textContent.split('·').map(t => t.trim()).find(t => t && !/^team of/i.test(t)));
  const nlTitle = await ntp.$eval('#work .card:not(.launch) h3', e => e.textContent);
  await ntp.keyboard.press('Control+k');
  await ntp.fill('#palIn', 'tech ' + nonLaunch);
  const opts = await ntp.$$eval('#palList [role=option]', o => o.map(x => x.textContent));
  const want = opts.findIndex(t => t.startsWith('Tech: ' + nonLaunch + ' — ' + nlTitle));
  assert(want >= 0, 'non-clickable card is listed: ' + opts);
  for (let i = 0; i < want; i++) await ntp.keyboard.press('ArrowDown');
  await ntp.keyboard.press('Enter'); await ntp.waitForTimeout(500);
  assert(!(await ntp.isVisible('#shipModal')), 'no dialog for a card without one');
  assert.equal(await ntp.evaluate(() => document.activeElement.textContent), nlTitle, 'focus lands on the card heading');
  assert.equal(await ntp.$$eval('#work .card', c => c.filter(x => !x.hidden).length), 4, 'work filter was reset so the card is visible');
  await ntp.close();

  step("palette: skills and roles are searchable");
  p = await open();
  await p.keyboard.press('Control+k');
  assert.equal(await p.$$eval('#palList [role=option]', o => o.filter(x => /^(Skill|Role|Tech|Used in):/.test(x.textContent)).length), 0, 'skills and roles are hidden while the query is empty');
  await p.fill('#palIn', 'redux');
  assert.equal(await p.textContent('#palList [role=option]:first-child'), 'Skill: Reduxskills', 'skill result');
  await p.keyboard.press('Enter'); await p.waitForTimeout(400);
  assert.equal(await p.inputValue('.sk-q'), 'Redux', 'skills search is prefilled');
  assert.equal(await p.$$eval('#skPanel .chip:not([hidden])', c => c.length), 1, 'only the chosen skill is shown');
  assert.equal(await p.evaluate(() => document.activeElement.className), 'sk-q', 'skills search is focused');
  assert.equal(await p.$eval('#skPanel .chip:not([hidden])', c => c.getAttribute('aria-pressed')), 'true', 'palette skill selects its chip');
  assert(await p.isVisible('.sk-used'), 'palette skill opens the evidence panel');
  assert.match(await p.textContent('.sk-note'), /^Redux shows up in \d+ place/, 'evidence count is announced');
  // "Used in" results jump to each place that mentions the skill
  await p.keyboard.press('Control+k');
  await p.fill('#palIn', 'used in react');
  const used = await p.$$eval('#palList [role=option]', o => o.map(x => x.textContent));
  assert(used.filter(t => t.startsWith('Used in: React — ')).length === 4 && used.every(t => t.startsWith('Used in: React')), 'used-in results: ' + used);
  assert(used.some(t => t.includes('StudyNotion v2')), 'a project is listed');
  await p.keyboard.press('Enter'); await p.waitForTimeout(500);
  assert(await p.isVisible('#shipModal') || await p.evaluate(() => document.activeElement.tagName === 'H3'), 'used-in result jumps to the place');
  if (await p.isVisible('#shipModal')) { await p.keyboard.press('Escape'); await p.waitForTimeout(300); }
  await p.keyboard.press('Control+k');
  await p.fill('#palIn', 'skill typescript');
  await p.keyboard.press('Enter'); await p.waitForTimeout(400);
  assert.equal(await p.$eval('#skPanel .chip[aria-pressed=true]', c => c.textContent), 'TypeScript', 'second skill is the pressed chip');
  assert.equal(await p.$$eval('.sk-used', e => e.filter(x => !x.hidden).length), 1, 'picking a second skill leaves one open panel');
  assert.equal(await p.$$eval('#skPanel .chip[aria-pressed=true]', c => c.length), 1, 'only one chip pressed');
  await p.keyboard.press('Control+k');
  await p.fill('#palIn', 'tech vite');
  assert.equal(await p.textContent('#palList [role=option]:first-child'), 'Tech: Vite — DualMindproject', 'tech result');
  await p.keyboard.press('Enter'); await p.waitForTimeout(400);
  assert(await p.isVisible('#shipModal'), 'tech result opens the project');
  assert(p.url().endsWith('#project-dm'), 'tech result opens the matching project');
  await p.keyboard.press('Escape'); await p.waitForTimeout(300);
  await p.keyboard.press('Control+k');
  await p.fill('#palIn', 'role docprime');
  assert.match(await p.textContent('#palList [role=option]:first-child'), /^Role: .*Docprime/, 'role result');
  await p.keyboard.press('Enter'); await p.waitForTimeout(400);
  assert.equal(await p.evaluate(() => document.activeElement.tagName + document.activeElement.closest('.xrow').querySelector('.org').textContent.slice(0, 8)), 'H3Docprime', 'role heading is focused');
  await p.close();

  // deep link
  step("deep link");
  p = await open('#project-sn2');
  assert(await p.isVisible('#shipModal'), 'deep link opens dialog');
  await p.close();

  // keyboard only: Tab from the top visits every control once, in document order, each with a visible focus ring
  step("keyboard walkthrough: every stop reachable, ordered, ringed");
  p = await open();
  const stops = [];
  for (let i = 0; i < 150; i++) {
    await p.keyboard.press('Tab');
    const s = await p.evaluate(() => {
      const e = document.activeElement;
      if (!e || e === document.body) return null;
      const cs = getComputedStyle(e);
      const ring = (cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0) || cs.boxShadow !== 'none';
      const before = window.__prev ? !!(window.__prev.compareDocumentPosition(e) & Node.DOCUMENT_POSITION_FOLLOWING) : true;
      window.__prev = e;
      return { id: e.id || e.getAttribute('href') || e.className || e.tagName, ring, before, shown: e.getClientRects().length > 0 };
    });
    if (!s) break;
    stops.push(s);
  }
  assert(stops.length > 15 && stops.length < 150, 'Tab walks through the page and leaves it again (' + stops.length + ' stops)');
  assert.equal(stops[0].id, '#main', 'skip link is the first stop');
  assert(stops.every(s => s.shown), 'no focus stop is invisible: ' + JSON.stringify(stops.find(s => !s.shown)));
  assert(stops.every(s => s.ring), 'every stop shows a focus ring: ' + JSON.stringify(stops.find(s => !s.ring)));
  assert(stops.every(s => s.before), 'tab order follows document order: ' + JSON.stringify(stops.find(s => !s.before)));
  await p.close();

  // a broken enhancement block must not take the rest of the page down
  step("a script block that throws leaves the other blocks working");
  const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
  const broken = html.replace(/data-roles='[^']*'/, "data-roles='not json'");
  assert(broken !== html, 'failure injected');
  const bp = await b.newPage({ viewport: { width: 1000, height: 800 } });
  const brokenErrors = [];
  bp.on('pageerror', e => brokenErrors.push(e.message));
  await bp.setContent(broken);
  assert(brokenErrors.length > 0, 'the injected failure did throw');
  const theme0 = await bp.evaluate(() => document.documentElement.dataset.theme);
  await bp.click('#themeBtn');
  assert.notEqual(await bp.evaluate(() => document.documentElement.dataset.theme), theme0, 'theme toggle still works');
  await bp.click('.sk-tabs [role=tab]:nth-child(2)');
  assert(await bp.$$eval('#skPanel .chip', c => c.some(x => x.hidden)), 'skills tabs still filter');
  await bp.click('[data-project="sn2"]');
  assert(await bp.isVisible('#shipModal'), 'project dialog still opens');
  await bp.keyboard.press('Escape'); await bp.waitForTimeout(300);
  await bp.keyboard.press('Control+k');
  assert(await bp.isVisible('#palIn'), 'command palette still opens');
  await bp.close();

  // performance budget: growth gets noticed
  step("performance budget: size, requests, no third-party script");
  assert(Buffer.byteLength(html) < 110 * 1024, 'index.html stays under 110 KB (is ' + Buffer.byteLength(html) + ' B)');
  assert(!/<script[^>]*\ssrc=/i.test(html), 'no external <script src>');
  const sheets = [...html.matchAll(/<link[^>]*rel="stylesheet"[^>]*>/gi)].map(m => m[0]);
  assert(sheets.every(t => t.includes('https://fonts.googleapis.com/')), 'only the font stylesheet is external');
  assert(sheets.every(t => t.includes('display=swap')), 'web fonts use display=swap');
  const reqs = [];
  const pp = await b.newPage({ viewport: { width: 1000, height: 800 } });
  pp.on('request', r => reqs.push(r.url()));
  await pp.goto(url); await pp.waitForTimeout(500);
  const own = reqs.filter(u => u.startsWith('file:'));
  assert(own.length <= 4, 'at most 4 own requests (' + own.length + '): ' + own.join(' '));
  assert(reqs.every(u => u.startsWith('file:') || u.startsWith('data:') || /^https:\/\/fonts\.g(oogleapis|static)\.com\//.test(u)), 'no request outside the font host');
  await pp.close();

  step('page errors across all sections');
  assert.deepEqual(errors, [], 'no page errors');
  await b.close();
  console.log(`all checks passed (${sections.length} sections)`);
})().catch(e => {
  console.error(`FAILED in section ${sections.length}: ${section}\n${e.message}`);
  process.exit(1);
});
