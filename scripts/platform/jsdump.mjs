// Load app+card, save all JS responses, report which contain query/save endpoints.
import puppeteer from 'puppeteer';
import fs from 'fs';
const [, , stateFile, cardHash, outDir, waitSec = '35'] = process.argv;
const BASE = 'https://study-mirea389.cloudbpm.ru';
const state = JSON.parse(fs.readFileSync(stateFile, 'utf8'));
fs.mkdirSync(outDir, { recursive: true });
const browser = await puppeteer.launch({ headless: true,
  args: ['--no-sandbox', '--disable-blink-features=AutomationControlled', '--window-size=1600,1000'],
  defaultViewport: { width: 1600, height: 1000 } });
const page = await browser.newPage();
page.setDefaultTimeout(120000);
const hits = [];
page.on('response', async (res) => {
  const url = res.url();
  if (!/\.js(\?|$)/i.test(url)) return;
  try {
    const t = await res.text();
    if (/InsertQuery|UpdateQuery|DeleteQuery|EntityDataService|SyncReply/.test(t)) {
      const name = url.split('/').pop().split('?')[0].replace(/[^\w.-]/g, '_');
      fs.writeFileSync(`${outDir}/${name}`, t);
      const pats = {};
      for (const p of ['InsertQuery','UpdateQuery','DeleteQuery','EntityDataService','SyncReply','DataService/json']) {
        pats[p] = (t.match(new RegExp(p, 'g')) || []).length;
      }
      hits.push({ url: url.slice(0, 150), size: t.length, pats });
    }
  } catch {}
});
await page.setCookie(...state.cookies);
await page.goto(BASE + '/Nui/ViewModule.aspx', { waitUntil: 'domcontentloaded' });
await page.evaluate((e) => { for (const { name, value } of e) localStorage.setItem(name, value); }, state.origins[0].localStorage);
await page.reload({ waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => document.body.innerText.length > 200, { timeout: 120000 });
await new Promise(r => setTimeout(r, 5000));
if (cardHash) {
  await page.evaluate((h) => { location.hash = h; }, cardHash);
  await new Promise(r => setTimeout(r, parseInt(waitSec) * 1000));
}
console.log('HITS:', hits.length);
for (const h of hits) console.log(JSON.stringify(h));
await browser.close();
