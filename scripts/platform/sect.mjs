// Capture a section page (e.g. #SectionModuleV2/...) with network log + screenshots.
// Usage: node sect.mjs <state.json> <hash> <shotPrefix> [waitSec]
import puppeteer from 'puppeteer';
import fs from 'fs';

const [, , stateFile, hash, shotPrefix, waitSec = '30'] = process.argv;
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
      if (text.length < 300000) netlog.push({ url: url.slice(0, 200), status: res.status(), body: text.slice(0, 80000) });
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
netlog.length = 0;
await page.evaluate((h) => { location.hash = h; }, hash);
await new Promise(r => setTimeout(r, parseInt(waitSec) * 1000));
// scroll through page to trigger lazy content
await page.evaluate(async () => {
  const el = document.scrollingElement || document.documentElement;
  for (let y = 0; y <= el.scrollHeight; y += 700) { el.scrollTop = y; await new Promise(r => setTimeout(r, 300)); }
  el.scrollTop = 0;
});
await new Promise(r => setTimeout(r, 5000));

await page.screenshot({ path: shotPrefix + '.png' });
await page.screenshot({ path: shotPrefix + '-full.png', fullPage: true });
fs.writeFileSync(shotPrefix + '-net.json', JSON.stringify(netlog, null, 1));
const st = await page.evaluate(() => ({
  url: location.href, hash: location.hash,
  text: (document.body.innerText || '').replace(/\s+/g, ' ').slice(0, 8000),
}));
fs.writeFileSync(shotPrefix + '.json', JSON.stringify(st, null, 1));
console.log('URL:', st.url);
console.log('TEXT:', st.text.slice(0, 3000));
console.log('NET entries:', netlog.length);
await browser.close();
