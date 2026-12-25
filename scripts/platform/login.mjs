// Login helper for the ProfIT study stand. Saves storage state for reuse.
// Usage: node login.mjs <user> <pass> <stateOut.json> [screenshotPrefix]
import puppeteer from 'puppeteer';
import fs from 'fs';

const [, , user, pass, stateOut, shotPrefix] = process.argv;
const BASE = 'https://study-mirea389.cloudbpm.ru';
const SHOT = shotPrefix || '/tmp/bpmsoft-login';

const browser = await puppeteer.launch({
  headless: true,
  args: ['--no-sandbox', '--disable-blink-features=AutomationControlled',
         '--window-size=1600,1000'],
  defaultViewport: { width: 1600, height: 1000 },
});
const page = await browser.newPage();
page.setDefaultTimeout(90000);

await page.goto(BASE + '/Login/Login.html', { waitUntil: 'domcontentloaded' });
await page.waitForSelector('#loginEdit-el', { visible: true });
await new Promise(r => setTimeout(r, 1500));

await page.click('#loginEdit-el', { clickCount: 3 });
await page.type('#loginEdit-el', user, { delay: 15 });
await page.click('#passwordEdit-el', { clickCount: 3 });
await page.type('#passwordEdit-el', pass, { delay: 15 });
await page.screenshot({ path: SHOT + '-filled.png' });

await Promise.all([
  page.waitForNavigation({ waitUntil: 'networkidle2', timeout: 120000 }).catch(() => {}),
  page.click('[data-item-marker="btnLogin"]'),
]);
await new Promise(r => setTimeout(r, 10000));
console.log('url after login:', page.url());
console.log('title:', await page.title());
await page.screenshot({ path: SHOT + '-after.png' });

const state = await page.evaluate(() => ({
  url: location.href,
  hash: location.hash,
  text: document.body.innerText.replace(/\s+/g, ' ').slice(0, 1500),
}));
console.log('STATE:', JSON.stringify(state, null, 1));

const client = await page.createCDPSession();
const { cookies } = await client.send('Network.getAllCookies');
const storage = await page.evaluate(() => {
  const out = {};
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i); out[k] = localStorage.getItem(k);
  }
  return out;
});
fs.writeFileSync(stateOut, JSON.stringify({ cookies, origins: [{ origin: BASE, localStorage: Object.entries(storage).map(([name, value]) => ({ name, value })) }] }, null, 1));
console.log('state saved to', stateOut, '| cookies:', cookies.length, '| ls keys:', Object.keys(storage).length);
await browser.close();
