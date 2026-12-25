// Generic: load app with state, click element by visible text, wait, screenshot+dump.
// Usage: node clicktext.mjs <state.json> <text> <shotPrefix> [waitSec] [selectorHint]
import puppeteer from 'puppeteer';
import fs from 'fs';

const [, , stateFile, text, shotPrefix, waitSec = '15', selHint = ''] = process.argv;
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
await new Promise(r => setTimeout(r, 5000));

// Optionally navigate to a hash first
if (process.env.GOTO_HASH) {
  await page.evaluate((h) => { location.hash = h; }, process.env.GOTO_HASH);
  await new Promise(r => setTimeout(r, 8000));
}

const res = await page.evaluate((txt, hint) => {
  const scope = hint ? document.querySelectorAll(hint) : [document.body];
  const els = [];
  for (const s of scope) els.push(...s.querySelectorAll('*'));
  const leaf = els.filter(e => e.children.length === 0 || (e.innerText || '').trim() === txt);
  const exact = leaf.find(e => (e.innerText || '').trim() === txt && e.offsetWidth > 0);
  const contains = !exact && leaf.find(e => (e.innerText || '').includes(txt) && e.offsetWidth > 0 && (e.innerText||'').length < txt.length + 40);
  const el = exact || contains;
  if (!el) {
    const all = Array.from(document.querySelectorAll('*')).filter(e => e.children.length === 0 && (e.innerText||'').trim() === txt && e.offsetWidth > 0);
    return { found: false, candidates: all.slice(0, 5).map(e => e.tagName + '|' + (e.className||'').toString().slice(0,60)) };
  }
  el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
  return { found: true, tag: el.tagName, cls: (el.className||'').toString().slice(0,80), text: (el.innerText||'').trim().slice(0,80) };
}, text, selHint);
console.log('CLICK:', JSON.stringify(res));

await new Promise(r => setTimeout(r, parseInt(waitSec) * 1000));
const st = await page.evaluate(() => ({
  url: location.href, hash: location.hash,
  text: (document.body.innerText || '').replace(/\s+/g, ' ').slice(0, 5000),
}));
await page.screenshot({ path: shotPrefix + '.png' });
fs.writeFileSync(shotPrefix + '.json', JSON.stringify(st, null, 1));
console.log('URL:', st.url, '| HASH:', st.hash);
console.log('TEXT:', st.text.slice(0, 2000));
await browser.close();
