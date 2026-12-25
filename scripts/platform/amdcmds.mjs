// List AMD-defined modules related to data/query/service + their URLs.
import puppeteer from 'puppeteer';
import fs from 'fs';
const [, , stateFile, shotPrefix, waitSec = '30'] = process.argv;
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
await new Promise(r => setTimeout(r, parseInt(waitSec) * 1000));
const out = await page.evaluate(() => {
  const res = { defined: [], paths: {}, urlArgs: null };
  try {
    const ctx = window.require && window.require.s && window.require.s.contexts && window.require.s.contexts._;
    if (ctx) {
      res.defined = Object.keys(ctx.defined || {}).filter(n => /query|service|entity|data|insert|update|delete|rest/i.test(n)).slice(0, 200);
      const paths = (ctx.config && ctx.config.paths) || {};
      for (const k of Object.keys(paths)) if (/query|service|entity|data|insert|update/i.test(k)) res.paths[k] = paths[k];
    }
  } catch (e) { res.err = String(e); }
  // also try BPMSoft global service registry
  try {
    res.bpmKeys = Object.keys(window.BPMSoft || {}).filter(k => /service|data|query|entity/i.test(k)).slice(0, 100);
  } catch (e) {}
  return res;
});
fs.writeFileSync(shotPrefix + '.json', JSON.stringify(out, null, 1));
console.log(JSON.stringify(out, null, 1).slice(0, 4000));
await browser.close();
