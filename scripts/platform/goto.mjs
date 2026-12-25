// Load stand, go to hash route, dump interactive elements matching a text.
// Usage: node goto.mjs <state.json> <hash> <shotPrefix> [waitSec]
import puppeteer from 'puppeteer';
import fs from 'fs';

const [, , stateFile, hash, shotPrefix, waitSec = '20'] = process.argv;
const BASE = 'https://study-mirea389.cloudbpm.ru';
const state = JSON.parse(fs.readFileSync(stateFile, 'utf8'));

const browser = await puppeteer.launch({
  headless: true,
  args: ['--no-sandbox', '--disable-blink-features=AutomationControlled', '--window-size=1600,1000'],
  defaultViewport: { width: 1600, height: 1000 },
});
const page = await browser.newPage();
page.setDefaultTimeout(120000);
await page.setCookie(...state.cookies);
await page.goto(BASE + '/Nui/ViewModule.aspx', { waitUntil: 'domcontentloaded' });
await page.evaluate((entries) => {
  for (const { name, value } of entries) localStorage.setItem(name, value);
}, state.origins[0].localStorage);
await page.reload({ waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => document.body.innerText.length > 200, { timeout: 120000 });
await new Promise(r => setTimeout(r, 4000));
await page.evaluate((h) => { location.hash = h; }, hash);
await new Promise(r => setTimeout(r, parseInt(waitSec) * 1000));

const st = await page.evaluate(() => ({
  url: location.href, hash: location.hash,
  text: (document.body.innerText || '').replace(/\s+/g, ' ').slice(0, 6000),
}));
await page.screenshot({ path: shotPrefix + '.png' });
fs.writeFileSync(shotPrefix + '.json', JSON.stringify(st, null, 1));
console.log('URL:', st.url, '| HASH:', st.hash);
console.log('TEXT:', st.text.slice(0, 2500));

// dump clickable candidates containing 'ProfIT' or dashboard-ish items
const cand = await page.evaluate(() => {
  const out = [];
  for (const e of document.querySelectorAll('a, [class*=item], [class*=card], [class*=tile], [class*=title], span, div')) {
    const t = (e.innerText || '').trim();
    if (/ProfIT|Данные на|R-\d|PR13/.test(t) && t.length < 120 && e.offsetWidth > 0) {
      out.push({ tag: e.tagName, cls: (e.className || '').toString().slice(0, 90), text: t.slice(0, 90) });
    }
    if (out.length > 60) break;
  }
  return out;
});
fs.writeFileSync(shotPrefix + '-cands.json', JSON.stringify(cand, null, 1));
console.log('CANDS:', cand.length);
await browser.close();
