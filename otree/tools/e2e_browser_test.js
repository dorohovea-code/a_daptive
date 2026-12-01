const puppeteer = require('C:/Users/kolesnik/Tools/nodejs/node-v24.18.0-win-x64/node_modules/@mermaid-js/mermaid-cli/node_modules/puppeteer');
const OUT = require('path').join(__dirname, '..', 'docs', 'screenshots') + '/';
const BASE = 'http://localhost:8123';
const log = (...a) => console.log(...a);

(async () => {
  const browser = await puppeteer.launch({
    executablePath: 'C:/Users/kolesnik/.cache/puppeteer/chrome/win64-150.0.7871.24/chrome-win64/chrome.exe',
    args: ['--no-sandbox', '--disable-gpu'], headless: true,
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 1000, height: 900, deviceScaleFactor: 1 });
  page.on('pageerror', (e) => log('PAGE ERROR:', e.message));

  // admin: create the session in the room (as the lecturer/admin would)
  await page.goto(`${BASE}/room_without_session/stats_practice`, { waitUntil: 'networkidle2' });
  if (await page.$('#btn-create-session')) {
    await page.select('#session_config', 'adaptive_practice');
    await page.type('#num_participants', '30');
    await page.screenshot({ path: OUT + '5_admin_create_session.png', fullPage: true });
    await page.click('#btn-create-session');
    await page.waitForFunction(() => !location.pathname.includes('room_without_session'), { timeout: 30000 });
    log('admin session created ->', page.url().replace(BASE, ''));
  }
  await page.goto(`${BASE}/room/stats_practice`, { waitUntil: 'networkidle2' });
  await page.screenshot({ path: OUT + '0_room_welcome.png', fullPage: true });
  await page.type('input[name="participant_label"]', 'S001');
  await Promise.all([page.waitForNavigation({ waitUntil: 'networkidle2' }), page.click('button, input[type="submit"]')]);
  log('1 url:', page.url().replace(BASE, ''));
  await page.click('input[name="consent"][value="True"]');
  await Promise.all([page.waitForNavigation({ waitUntil: 'networkidle2' }), page.click('.otree-btn-next')]);
  log('2 url:', page.url().replace(BASE, ''));
  await Promise.all([page.waitForNavigation({ waitUntil: 'networkidle2' }), page.click('.otree-btn-next')]);
  log('3 url:', page.url().replace(BASE, ''));
  await page.waitForSelector('.topic-row', { timeout: 15000 });
  log('topics:', await page.$$eval('.topic-name', (els) => els.map((e) => e.textContent).join(' | ')));
  await page.screenshot({ path: OUT + '1_practice_start.png', fullPage: true });

  const practise = async (topic) => {
    for (const r of await page.$$('.topic-row')) {
      const name = await r.$eval('.topic-name', (e) => e.textContent);
      if (name === topic) { await (await r.$('button')).click(); return; }
    }
  };
  const waitItem = async (prev) => page.waitForFunction((p) => {
    const t = document.querySelector('#item-title').textContent; return t && t !== p;
  }, { timeout: 10000 }, prev);

  await practise('Linear functions');
  await waitItem('');
  let title = await page.$eval('#item-title', (e) => e.textContent);
  log('first item:', title, '| katex spans:', await page.$$eval('#item-stem .katex', (e) => e.length));
  await page.reload({ waitUntil: 'networkidle2' });
  await page.waitForFunction(() => document.querySelector('#item-title').textContent, { timeout: 10000 });
  log('after reload same item:', (await page.$eval('#item-title', (e) => e.textContent)) === title);

  let shotGraph = false, shotFeedback = false;
  for (let i = 0; i < 9; i++) {
    title = await page.$eval('#item-title', (e) => e.textContent);
    const hasCanvas = (await page.$$('#item-stem canvas')).length > 0;
    if (hasCanvas && !shotGraph) {
      await page.screenshot({ path: OUT + '3_item_with_graph.png', fullPage: true });
      shotGraph = true; log('graph item:', title);
    }
    await page.type('#ans-input', '1');
    await page.click('#btn-submit');
    await page.waitForFunction(() => document.querySelector('#feedback').textContent.length > 0, { timeout: 10000 });
    if (!shotFeedback) {
      await page.screenshot({ path: OUT + '2_item_feedback.png', fullPage: true });
      shotFeedback = true; log('feedback:', await page.$eval('#feedback', (e) => e.textContent));
    }
    await page.click('#btn-next');
    try { await waitItem(title); } catch (e) { log('no more items:', await page.$eval('#message', (e2) => e2.textContent)); break; }
  }

  await practise('Quadratic functions');
  await page.waitForFunction(() => document.querySelector('#item-header').textContent === 'Quadratic functions', { timeout: 10000 });
  for (let i = 0; i < 9 && (await page.$$('input[name="ans"]')).length === 0; i++) {
    title = await page.$eval('#item-title', (e) => e.textContent);
    await page.type('#ans-input', '2');
    await page.click('#btn-submit');
    await page.waitForFunction(() => document.querySelector('#feedback').textContent.length > 0);
    await page.click('#btn-next');
    try { await waitItem(title); } catch (e) { break; }
  }
  if ((await page.$$('input[name="ans"]')).length) {
    await page.screenshot({ path: OUT + '4_mcq_item.png', fullPage: true });
    log('mcq item:', await page.$eval('#item-title', (e) => e.textContent));
  }
  log('progress:', await page.$$eval('.topic-meta', (els) => els.map((e) => e.textContent).join(' | ')));

  const ctx = await browser.createBrowserContext();
  const p2 = await ctx.newPage();
  await p2.setViewport({ width: 1000, height: 900 });
  await p2.goto(`${BASE}/room/stats_practice?participant_label=S001&welcome_page_ok=1`, { waitUntil: 'networkidle2' });
  await p2.waitForSelector('.topic-row', { timeout: 15000 });
  log('return visit page:', p2.url().replace(BASE, ''), '| progress kept:',
      await p2.$$eval('.topic-meta', (els) => els.map((e) => e.textContent).join(' | ')));
  await browser.close();
})().catch((e) => { console.error('E2E FAILED:', e.message); process.exit(1); });
