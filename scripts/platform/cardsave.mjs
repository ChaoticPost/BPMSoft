// Open a record card, capture all data-mutating requests, optionally click Save.
// Usage: node cardsave.mjs <state.json> <cardHash> <shotPrefix> [clickSave=1] [waitSec]
import puppeteer from 'puppeteer';
import fs from 'fs';

const [, , stateFile, cardHash, shotPrefix, clickSave = '1', waitSec = '20'] = process.argv;
const BASE = 'https://study-mirea389.cloudbpm.ru';
const state = JSON.parse(fs.readFileSync(stateFile, 'utf8'));

const browser = await puppeteer.launch({
  headless: true,
  args: ['--no-sandbox', '--disable-blink-features=AutomationControlled', '--window-size=1600,1000'],
  defaultViewport: { width: 1600, height: 1000 },
});
const page = await browser.newPage();
page.setDefaultTimeout(120000);

const reqs = [];
page.on('request', (req) => {
  const url = req.url();
  if (/DataService|ServiceModel|EntityData|rest\//i.test(url) && req.method() === 'POST') {
    let body = '';
    try { body = (req.postData() || '').slice(0, 3000); } catch {}
    reqs.push({ url: url.slice(0, 160), body });
  }
});

await page.setCookie(...state.cookies);
await page.goto(BASE + '/Nui/ViewModule.aspx', { waitUntil: 'domcontentloaded' });
await page.evaluate((entries) => {
  for (const { name, value } of entries) localStorage.setItem(name, value);
}, state.origins[0].localStorage);
await page.reload({ waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => document.body.innerText.length > 200, { timeout: 120000 });
await new Promise(r => setTimeout(r, 4000));

await page.evaluate((h) => { location.hash = h; }, cardHash);
await new Promise(r => setTimeout(r, parseInt(waitSec) * 1000));
await page.screenshot({ path: shotPrefix + '-card.png' });
const txt = await page.evaluate(() => (document.body.innerText || '').replace(/\s+/g, ' ').slice(0, 2500));
console.log('CARD TEXT:', txt.slice(0, 800));

if (clickSave === '1') {
  reqs.length = 0;
  // find save button
  const clicked = await page.evaluate(() => {
    const els = Array.from(document.querySelectorAll('button, [role=button], a, span, div'));
    const el = els.find(e => /^(Сохранить|Save)$/.test((e.innerText || '').trim()) && e.offsetWidth > 0);
    if (!el) return null;
    el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    return (el.innerText || '').trim();
  });
  console.log('SAVE CLICK:', clicked);
  await new Promise(r => setTimeout(r, 8000));
  await page.screenshot({ path: shotPrefix + '-after-save.png' });
}

console.log('REQUESTS:');
for (const q of reqs) {
  console.log('POST', q.url);
  console.log('   ', q.body.replace(/\s+/g, ' ').slice(0, 1200));
}
fs.writeFileSync(shotPrefix + '-reqs.json', JSON.stringify(reqs, null, 1));
await browser.close();
