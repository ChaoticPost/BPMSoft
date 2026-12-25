// Dump clickable/action elements on current page (after card hash nav).
import puppeteer from 'puppeteer';
import fs from 'fs';
const [, , stateFile, cardHash, shotPrefix, waitSec = '25'] = process.argv;
const BASE = 'https://study-mirea389.cloudbpm.ru';
const state = JSON.parse(fs.readFileSync(stateFile, 'utf8'));
const browser = await puppeteer.launch({ headless: true,
  args: ['--no-sandbox', '--disable-blink-features=AutomationControlled', '--window-size=1600,1000'],
  defaultViewport: { width: 1600, height: 1000 } });
const page = await browser.newPage();
page.setDefaultTimeout(120000);
await page.setCookie(...state.cookies);
await page.goto(BASE + '/Nui/ViewModule.aspx', { waitUntil: 'domcontentloaded' });
await page.evaluate((e) => { for (const { name, value } of e) localStorage.setItem(name, value); }, state.origins[0].localStorage);
await page.reload({ waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => document.body.innerText.length > 200, { timeout: 120000 });
await new Promise(r => setTimeout(r, 4000));
await page.evaluate((h) => { location.hash = h; }, cardHash);
await new Promise(r => setTimeout(r, parseInt(waitSec) * 1000));
const dump = await page.evaluate(() => {
  const els = Array.from(document.querySelectorAll('button, [role=button], a, [class*=btn], [class*=action], [class*=save], [data-item-marker], [class*=t-btn]'));
  return els.filter(e => e.offsetWidth > 0).map(e => ({
    tag: e.tagName, cls: (e.className || '').toString().slice(0, 90),
    text: (e.innerText || e.title || e.getAttribute('aria-label') || '').trim().slice(0, 60),
    marker: e.getAttribute('data-item-marker') || '',
  })).filter(x => x.text || x.marker).slice(0, 120);
});
fs.writeFileSync(shotPrefix + '.json', JSON.stringify(dump, null, 1));
for (const d of dump) console.log(d.tag, '|', d.cls.slice(0, 50), '|', d.text, '|', d.marker);
await browser.close();
