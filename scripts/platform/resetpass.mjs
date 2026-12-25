// Reset a user's password via SysAdminUnit card (Supervisor session).
// Usage: node resetpass.mjs <state.json> <userCardId> <newPassword> <shotPrefix>
import puppeteer from 'puppeteer';
import fs from 'fs';

const [, , stateFile, userId, newPass, shotPrefix] = process.argv;
const BASE = 'https://study-mirea389.cloudbpm.ru';
const state = JSON.parse(fs.readFileSync(stateFile, 'utf8'));

const browser = await puppeteer.launch({
  headless: true,
  args: ['--no-sandbox', '--disable-blink-features=AutomationControlled', '--window-size=1600,1000'],
  defaultViewport: { width: 1600, height: 1000 },
});
const page = await browser.newPage();
page.setDefaultTimeout(150000);
const posts = [];
page.on('request', r => { if (/DataService|ServiceModel/.test(r.url()) && r.method() === 'POST') { try { posts.push({ url: r.url().slice(0, 120), body: (r.postData() || '').slice(0, 800) }); } catch {} } });
await page.setCookie(...state.cookies);
await page.goto(BASE + '/Nui/ViewModule.aspx', { waitUntil: 'domcontentloaded' });
await page.evaluate((entries) => { for (const { name, value } of entries) localStorage.setItem(name, value); }, state.origins[0].localStorage);
await page.reload({ waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => document.body.innerText.length > 200, { timeout: 150000 });
await new Promise(r => setTimeout(r, 4000));

await page.evaluate((h) => { location.hash = h; }, `#CardModuleV2/UserPageV2/edit/${userId}`);
await page.waitForFunction(() => document.body.innerText.includes('Аутентификация'), { timeout: 120000 });
await new Promise(r => setTimeout(r, 6000));

// click Аутентификация tab
const tc = await page.evaluate(() => {
  const tabs = [...document.querySelectorAll('li.ts-tabpanel-item, [class*=tabpanel] li')];
  const t = tabs.find(e => (e.innerText || '').trim() === 'Аутентификация');
  if (!t) return { found: false };
  t.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
  return { found: true };
});
console.log('auth tab:', JSON.stringify(tc));
await new Promise(r => setTimeout(r, 5000));

// ensure BPMSoft auth radio selected (default)
await page.evaluate(() => {
  const r = document.querySelector('#UserPageV2AuthFormRadioButton-el');
  if (r && !r.checked) r.click();
});
await new Promise(r => setTimeout(r, 1000));

// fill password fields
const filled = await page.evaluate((pw) => {
  const p1 = document.querySelector('#new-password-el');
  const p2 = document.querySelector('#new-password-confirmation-el');
  if (!p1 || !p2) return { ok: false, p1: !!p1, p2: !!p2 };
  for (const el of [p1, p2]) {
    el.focus();
    el.value = '';
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }
  // ExtJS-style: set value via native setter then events
  const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
  for (const el of [p1, p2]) {
    setter.call(el, pw);
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
    el.dispatchEvent(new Event('blur', { bubbles: true }));
  }
  return { ok: true, v1: p1.value.length, v2: p2.value.length };
}, newPass);
console.log('filled:', JSON.stringify(filled));
await page.screenshot({ path: shotPrefix + '-filled.png' });

// click Сохранить
const saveClicked = await page.evaluate(() => {
  const els = [...document.querySelectorAll('button, [role=button], span, a, div')];
  const el = els.find(e => (e.innerText || '').trim() === 'Сохранить' && e.offsetWidth > 0 && e.children.length <= 2);
  if (!el) return null;
  el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
  return el.tagName + '.' + (el.className || '').toString().slice(0, 60);
});
console.log('save click:', saveClicked);
await new Promise(r => setTimeout(r, 10000));
await page.screenshot({ path: shotPrefix + '-saved.png' });
const st = await page.evaluate(() => ({ url: location.href, text: (document.body.innerText || '').replace(/\s+/g, ' ').slice(0, 1500) }));
console.log('AFTER:', st.url);
console.log('TEXT:', st.text.slice(0, 800));
fs.writeFileSync(shotPrefix + '-posts.json', JSON.stringify(posts.slice(-30), null, 1));
console.log('POSTS:', posts.length);
for (const p of posts.slice(-10)) console.log(' -', p.url, '|', p.body.slice(0, 200));
await browser.close();
