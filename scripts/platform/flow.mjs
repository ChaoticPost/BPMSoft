// Flow: load app, go to hash, wait for text, click text, wait, screenshot+dump.
// Usage: node flow.mjs <state.json> <hash> <waitText> <clickText> <shotPrefix> [postWaitSec]
import puppeteer from 'puppeteer';
import fs from 'fs';

const [, , stateFile, hash, waitText, clickText, shotPrefix, postWait = '15'] = process.argv;
const BASE = 'https://study-mirea389.cloudbpm.ru';
const state = JSON.parse(fs.readFileSync(stateFile, 'utf8'));

const browser = await puppeteer.launch({
  headless: true,
  args: ['--no-sandbox', '--disable-blink-features=AutomationControlled', '--window-size=1600,1000'],
  defaultViewport: { width: 1600, height: 1000 },
});
const page = await browser.newPage();
page.setDefaultTimeout(150000);
await page.setCookie(...state.cookies);
await page.goto(BASE + '/Nui/ViewModule.aspx', { waitUntil: 'domcontentloaded' });
await page.evaluate((entries) => {
  for (const { name, value } of entries) localStorage.setItem(name, value);
}, state.origins[0].localStorage);
await page.reload({ waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => document.body.innerText.length > 200, { timeout: 150000 });
await new Promise(r => setTimeout(r, 4000));
await page.evaluate((h) => { location.hash = h; }, hash);

// wait for section content
try {
  await page.waitForFunction((t) => document.body.innerText.includes(t), { timeout: 120000 }, waitText);
} catch { console.log('waitText timeout:', waitText); }
await new Promise(r => setTimeout(r, 5000));

const clickRes = await page.evaluate((txt) => {
  // prefer clickable row/cell containing exact text
  const all = Array.from(document.querySelectorAll('td, a, span, div[role=gridcell], [class*=cell]'));
  const vis = all.filter(e => e.offsetWidth > 0);
  let el = vis.find(e => (e.innerText || '').trim() === txt);
  if (!el) el = vis.find(e => (e.innerText || '').includes(txt) && (e.innerText||'').trim().length < txt.length + 30);
  if (!el) return { found: false };
  el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
  return { found: true, tag: el.tagName, cls: (el.className||'').toString().slice(0,80) };
}, clickText);
console.log('CLICK:', JSON.stringify(clickRes));

await new Promise(r => setTimeout(r, parseInt(postWait) * 1000));
const st = await page.evaluate(() => ({
  url: location.href, hash: location.hash,
  text: (document.body.innerText || '').replace(/\s+/g, ' ').slice(0, 6000),
}));
await page.screenshot({ path: shotPrefix + '.png' });
fs.writeFileSync(shotPrefix + '.json', JSON.stringify(st, null, 1));
console.log('URL:', st.url, '| HASH:', st.hash);
console.log('TEXT:', st.text.slice(0, 2500));
await browser.close();
