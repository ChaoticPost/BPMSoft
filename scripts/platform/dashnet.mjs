// Capture dashboard tab with network logging of chart data + fullPage screenshot.
// Usage: node dashnet.mjs <state.json> <tabText> <shotPrefix> [waitSec]
import puppeteer from 'puppeteer';
import fs from 'fs';

const [, , stateFile, tabText, shotPrefix, waitSec = '30'] = process.argv;
const BASE = 'https://study-mirea389.cloudbpm.ru';
const state = JSON.parse(fs.readFileSync(stateFile, 'utf8'));

const browser = await puppeteer.launch({
  headless: true,
  args: ['--no-sandbox', '--disable-blink-features=AutomationControlled', '--window-size=1600,1000'],
  defaultViewport: { width: 1600, height: 1000 },
});
const page = await browser.newPage();
page.setDefaultTimeout(120000);

const netlog = [];
page.on('response', async (res) => {
  const url = res.url();
  const ct = res.headers()['content-type'] || '';
  if (/json|text/i.test(ct) && !/\.(js|css|png|svg|woff)/i.test(url)) {
    try {
      const text = await res.text();
      if (text.length < 200000) netlog.push({ url: url.slice(0, 200), status: res.status(), body: text.slice(0, 60000) });
    } catch {}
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
await page.evaluate(() => { location.hash = '#DashboardsModule'; });
await page.waitForFunction(() => document.body.innerText.includes('ProfIT.'), { timeout: 120000 });
await new Promise(r => setTimeout(r, 8000));

netlog.length = 0; // reset: only capture dashboard loads
const clickRes = await page.evaluate((txt) => {
  const tabs = Array.from(document.querySelectorAll('li.ts-box-sizing'));
  const tab = tabs.find(e => (e.innerText || '').trim() === txt);
  if (!tab) return { found: false };
  tab.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
  return { found: true };
}, tabText);
console.log('TAB CLICK:', JSON.stringify(clickRes));
if (!clickRes.found) { await browser.close(); process.exit(1); }

await new Promise(r => setTimeout(r, parseInt(waitSec) * 1000));
// scroll to bottom to trigger lazy widgets then back to top
await page.evaluate(async () => {
  const el = document.scrollingElement || document.documentElement;
  for (let y = 0; y <= el.scrollHeight; y += 600) { el.scrollTop = y; await new Promise(r => setTimeout(r, 250)); }
  el.scrollTop = 0;
});
await new Promise(r => setTimeout(r, 5000));

await page.screenshot({ path: shotPrefix + '.png' });
await page.screenshot({ path: shotPrefix + '-full.png', fullPage: true });
fs.writeFileSync(shotPrefix + '-net.json', JSON.stringify(netlog, null, 1));
console.log('NET entries:', netlog.length);
for (const n of netlog) console.log(' -', n.status, n.url);
await browser.close();
