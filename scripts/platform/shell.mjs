// Load stand with saved state, wait for app shell, dump navigation structure.
// Usage: node shell.mjs <state.json> <shotPrefix> [waitSec]
import puppeteer from 'puppeteer';
import fs from 'fs';

const [, , stateFile, shotPrefix, waitSec = '40'] = process.argv;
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
// set localStorage after origin exists
await page.evaluate((entries) => {
  for (const { name, value } of entries) localStorage.setItem(name, value);
}, state.origins[0].localStorage);
await page.reload({ waitUntil: 'domcontentloaded' });

const deadline = Date.now() + parseInt(waitSec) * 1000;
let last = '';
while (Date.now() < deadline) {
  await new Promise(r => setTimeout(r, 5000));
  const st = await page.evaluate(() => ({
    url: location.href,
    hash: location.hash,
    text: (document.body.innerText || '').replace(/\s+/g, ' ').slice(0, 400),
    sidebarItems: document.querySelectorAll('.t-main-menu__item, [class*=menu] a, .sidebar a').length,
  }));
  const line = JSON.stringify(st);
  if (line !== last) { console.log(`t+${Math.round((deadline - Date.now()) / 1000)}s-left`, line); last = line; }
  if (st.text.length > 100) break;
}
await page.screenshot({ path: shotPrefix + '-shell.png' });
// dump all clickable nav items
const nav = await page.evaluate(() => {
  const els = Array.from(document.querySelectorAll('a, [role=link], [class*=caption], li, span'));
  const seen = new Set(); const out = [];
  for (const el of els) {
    const t = (el.innerText || '').trim();
    if (t && t.length < 60 && el.offsetWidth > 0 && !seen.has(t)) {
      seen.add(t); out.push({ text: t, cls: (el.className || '').toString().slice(0, 80), tag: el.tagName });
    }
    if (out.length > 200) break;
  }
  return out;
});
fs.writeFileSync(shotPrefix + '-nav.json', JSON.stringify(nav, null, 1));
console.log('NAV items:', nav.length);
await page.screenshot({ path: shotPrefix + '-full.png', fullPage: false });
await browser.close();
