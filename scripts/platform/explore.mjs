// Explore the stand login page and dump DOM state over time.
import puppeteer from 'puppeteer';
import fs from 'fs';

const BASE = 'https://study-mirea389.cloudbpm.ru';
const browser = await puppeteer.launch({
  headless: true,
  args: ['--no-sandbox', '--disable-blink-features=AutomationControlled'],
  defaultViewport: { width: 1600, height: 1000 },
});
const page = await browser.newPage();
page.on('console', m => { const t = m.text(); if (!/deprecat|Download the React/i.test(t)) console.log('CON:', t.slice(0, 200)); });
page.on('pageerror', e => console.log('PAGEERR:', String(e).slice(0, 300)));
page.on('requestfailed', r => console.log('REQFAIL:', r.url().slice(0, 120), r.failure()?.errorText));

await page.goto(BASE + '/Login/Login.html', { waitUntil: 'domcontentloaded', timeout: 90000 });
for (let i = 0; i < 12; i++) {
  await new Promise(r => setTimeout(r, 5000));
  const st = await page.evaluate(() => ({
    url: location.href,
    inputs: document.querySelectorAll('input').length,
    buttons: document.querySelectorAll('button').length,
    text: document.body.innerText.replace(/\s+/g, ' ').slice(0, 300),
    readyState: document.readyState,
  }));
  console.log(`t=${(i + 1) * 5}s`, JSON.stringify(st));
  if (st.inputs > 0) break;
}
await page.screenshot({ path: '/tmp/bpmsoft-explore.png', fullPage: false });
const html = await page.content();
fs.writeFileSync('/tmp/bpmsoft-dom.html', html);
console.log('DOM saved, length', html.length);
await browser.close();
