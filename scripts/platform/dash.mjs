// Capture a dashboard tab in DashboardsModule: click tab, wait, screenshot, dump widget texts.
// Usage: node dash.mjs <state.json> <tabText> <shotPrefix> [waitSec]
import puppeteer from 'puppeteer';
import fs from 'fs';

const [, , stateFile, tabText, shotPrefix, waitSec = '25'] = process.argv;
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
await new Promise(r => setTimeout(r, 4000));
await page.evaluate(() => { location.hash = '#DashboardsModule'; });
await page.waitForFunction(() => document.body.innerText.includes('ProfIT.'), { timeout: 120000 });
await new Promise(r => setTimeout(r, 8000));

// click the dashboard tab
const clickRes = await page.evaluate((txt) => {
  const tabs = Array.from(document.querySelectorAll('li.ts-box-sizing'));
  const tab = tabs.find(e => (e.innerText || '').trim() === txt);
  if (!tab) return { found: false, tabs: tabs.map(t => (t.innerText||'').trim()).filter(Boolean) };
  tab.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
  return { found: true };
}, tabText);
console.log('TAB CLICK:', JSON.stringify(clickRes));
if (!clickRes.found) { await browser.close(); process.exit(1); }

// wait for widgets: look for chart wrappers / canvas
await new Promise(r => setTimeout(r, parseInt(waitSec) * 1000));
const st = await page.evaluate(() => {
  const widgets = Array.from(document.querySelectorAll('.module-container, .default-chart-wrapper, .default-widget-header'));
  const texts = {};
  document.querySelectorAll('.grid-layout-column, .grid-layout-row').forEach(() => {});
  // collect per-widget text: find widget header caption + body text
  const cols = Array.from(document.querySelectorAll('.grid-layout-column'));
  const out = cols.map(c => {
    const cap = c.querySelector('.default-widget-header, [class*=widget-header], [class*=caption]');
    const caption = cap ? (cap.innerText || '').trim() : '';
    const bodyText = (c.innerText || '').replace(/\s+/g, ' ').trim();
    const canvases = c.querySelectorAll('canvas').length;
    const svgs = c.querySelectorAll('svg').length;
    return { caption: caption.slice(0, 80), canvases, svgs, text: bodyText.slice(0, 400) };
  });
  return {
    url: location.href, hash: location.hash,
    widgetCount: cols.length,
    widgets: out,
    pageText: (document.body.innerText || '').replace(/\s+/g, ' ').slice(0, 6000),
  };
});
await page.screenshot({ path: shotPrefix + '.png' });
fs.writeFileSync(shotPrefix + '.json', JSON.stringify(st, null, 1));
console.log('WIDGETS:', st.widgetCount);
for (const w of st.widgets) console.log(' -', JSON.stringify(w).slice(0, 300));
await browser.close();
