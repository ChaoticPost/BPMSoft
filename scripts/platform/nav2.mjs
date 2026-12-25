// Navigate the stand UI: click a section menu item, wait, dump URL + screenshot.
// Usage: node nav2.mjs <state.json> <menuText> <shotPrefix> [extraWaitSec]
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
await page.waitForFunction(() => document.querySelector('.nav-menu__module-item'), { timeout: 120000 });
await new Promise(r => setTimeout(r, 4000));

const clicked = await page.evaluate((txt) => {
  const items = Array.from(document.querySelectorAll('.nav-menu__module-item'));
  const el = items.find(e => (e.innerText || '').trim() === txt && e.offsetWidth > 0);
  if (!el) return null;
  el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
  return 'clicked ' + txt;
}, menuText);
console.log(clicked);
if (!clicked) {
  const cands = await page.evaluate(() => Array.from(document.querySelectorAll('.nav-menu__module-item'))
    .map(e => (e.innerText || '').trim()).filter(Boolean));
  console.log('menu items:', JSON.stringify(cands));
  await browser.close(); process.exit(1);
}

// wait for section content
let lastHash = '';
for (let i = 0; i < 30; i++) {
  await new Promise(r => setTimeout(r, 5000));
  const st = await page.evaluate(() => ({
    url: location.href, hash: location.hash,
    text: (document.body.innerText || '').replace(/\s+/g, ' ').slice(0, 600),
  }));
  if (st.hash !== lastHash || (i > 4 && st.text.length > 300)) {
    console.log(`t=${(i + 1) * 5}s`, st.hash, '|', st.text.slice(0, 250));
    lastHash = st.hash;
  }
}
await new Promise(r => setTimeout(r, parseInt(extraWait) * 1000));
await page.screenshot({ path: shotPrefix + '.png' });
const dump = await page.evaluate(() => ({
  url: location.href, hash: location.hash,
  text: (document.body.innerText || '').replace(/\s+/g, ' ').slice(0, 4000),
}));
fs.writeFileSync(shotPrefix + '.json', JSON.stringify(dump, null, 1));
console.log('FINAL:', dump.url, dump.hash);
console.log('TEXT:', dump.text.slice(0, 1500));
await browser.close();
