// Load UI with state, navigate to a hash, log all XHR endpoints.
// Usage: node netprobe.mjs <state.json> <hash> <waitSec>
import puppeteer from 'puppeteer';
import fs from 'fs';

const [, , stateFile, hash, waitSec = '30'] = process.argv;
const BASE = 'https://study-mirea389.cloudbpm.ru';
const state = JSON.parse(fs.readFileSync(stateFile, 'utf8'));

const browser = await puppeteer.launch({
  headless: true,
  args: ['--no-sandbox', '--disable-blink-features=AutomationControlled', '--window-size=1600,1000'],
  defaultViewport: { width: 1600, height: 1000 },
});
const page = await browser.newPage();
page.setDefaultTimeout(120000);

const seen = new Map();
page.on('response', async (res) => {
  const url = res.url();
  if (!/DataService|ServiceModel|EntityData|rest\//i.test(url)) return;
  const key = res.request().method() + ' ' + url.split('?')[0];
  if (seen.has(key)) return;
  seen.set(key, res.status());
  let body = '';
  try { const t = await res.text(); body = t.slice(0, 300); } catch {}
  console.log(res.status(), res.request().method(), url.slice(0, 160));
  if (body) console.log('   ', body.replace(/\s+/g, ' ').slice(0, 250));
});

await page.setCookie(...state.cookies);
await page.goto(BASE + '/Nui/ViewModule.aspx', { waitUntil: 'domcontentloaded' });
await page.evaluate((entries) => {
  for (const { name, value } of entries) localStorage.setItem(name, value);
}, state.origins[0].localStorage);
await page.reload({ waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => document.body.innerText.length > 200, { timeout: 120000 });
await new Promise(r => setTimeout(r, 5000));
if (hash) {
  await page.evaluate((h) => { location.hash = h; }, hash);
  await new Promise(r => setTimeout(r, parseInt(waitSec) * 1000));
}
console.log('URL:', page.url());
console.log('ENDPOINTS:');
for (const [k, v] of seen) console.log(' ', v, k);
await browser.close();
