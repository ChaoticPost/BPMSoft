// Navigate the stand UI: click a menu item by text, wait, dump URL + screenshot.
// Usage: node nav.mjs <state.json> <menuText> <shotPrefix> [extraWaitSec]
import puppeteer from 'puppeteer';
import fs from 'fs';

const [, , stateFile, menuText, shotPrefix, extraWait = '20'] = process.argv;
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
// wait for menu
await page.waitForFunction(() => document.body.innerText.includes('Промокоды'), { timeout: 120000 });
await new Promise(r => setTimeout(r, 3000));

// click menu item by exact text
const clicked = await page.evaluate((txt) => {
  const items = Array.from(document.querySelectorAll('.p-panelmenu-item, [class*=panelmenu] li, a, span'));
  const el = items.find(e => (e.innerText || '').trim() === txt && e.offsetWidth > 0);
  if (!el) return null;
  el.click();
  return el.tagName + '.' + (el.className || '').toString().slice(0, 60);
}, menuText);
console.log('clicked:', clicked);
if (!clicked) {
  // list candidate items containing text
  const cands = await page.evaluate((txt) => Array.from(document.querySelectorAll('*'))
    .filter(e => e.children.length === 0 && (e.innerText || '').includes(txt) && e.offsetWidth > 0)
    .map(e => e.tagName + '|' + (e.innerText || '').trim().slice(0, 50) + '|' + (e.className || '').toString().slice(0, 60)).slice(0, 10), menuText);
  console.log('candidates:', JSON.stringify(cands));
}

// wait for hash/url change and content
let lastUrl = '';
for (let i = 0; i < 24; i++) {
  await new Promise(r => setTimeout(r, 5000));
  const st = await page.evaluate(() => ({
    url: location.href, hash: location.hash,
    text: (document.body.innerText || '').replace(/\s+/g, ' ').slice(0, 500),
  }));
  if (st.url !== lastUrl || st.text.length > 200) {
    console.log(`t=${(i + 1) * 5}s`, st.url, '|', st.hash, '|', st.text.slice(0, 200));
    lastUrl = st.url;
  }
  if (st.hash && !st.hash.includes('HomePage') && st.text.length > 100) break;
}
await new Promise(r => setTimeout(r, parseInt(extraWait) * 1000));
await page.screenshot({ path: shotPrefix + '.png' });
const dump = await page.evaluate(() => ({
  url: location.href, hash: location.hash,
  text: (document.body.innerText || '').replace(/\s+/g, ' ').slice(0, 3000),
}));
fs.writeFileSync(shotPrefix + '.json', JSON.stringify(dump, null, 1));
console.log('FINAL:', dump.url, dump.hash);
console.log('TEXT:', dump.text.slice(0, 1200));
await browser.close();
