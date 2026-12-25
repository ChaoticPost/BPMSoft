// Open card, edit a numeric field, capture save request, then revert.
// Usage: node cardsave2.mjs <state.json> <cardHash> <shotPrefix> <fieldLabel> <newValue> <revertValue>
import puppeteer from 'puppeteer';
import fs from 'fs';
const [, , stateFile, cardHash, shotPrefix, fieldLabel, newValue, revertValue] = process.argv;
const BASE = 'https://study-mirea389.cloudbpm.ru';
const state = JSON.parse(fs.readFileSync(stateFile, 'utf8'));
const browser = await puppeteer.launch({ headless: true,
  args: ['--no-sandbox', '--disable-blink-features=AutomationControlled', '--window-size=1600,1000'],
  defaultViewport: { width: 1600, height: 1000 } });
const page = await browser.newPage();
page.setDefaultTimeout(120000);
const reqs = [];
page.on('request', (req) => {
  const url = req.url();
  if (/DataService|ServiceModel|EntityData|rest\//i.test(url) && req.method() === 'POST') {
    let body = ''; try { body = (req.postData() || '').slice(0, 4000); } catch {}
    reqs.push({ url: url.slice(0, 170), body });
  }
});
page.on('response', async (res) => {
  const url = res.url();
  if (/InsertQuery|UpdateQuery|DeleteQuery|EntityDataService/i.test(url)) {
    let body = ''; try { body = (await res.text()).slice(0, 1500); } catch {}
    console.log('RESP', res.status(), url.slice(0, 140));
    console.log('   ', body.replace(/\s+/g, ' ').slice(0, 800));
  }
});
await page.setCookie(...state.cookies);
await page.goto(BASE + '/Nui/ViewModule.aspx', { waitUntil: 'domcontentloaded' });
await page.evaluate((e) => { for (const { name, value } of e) localStorage.setItem(name, value); }, state.origins[0].localStorage);
await page.reload({ waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => document.body.innerText.length > 200, { timeout: 120000 });
await new Promise(r => setTimeout(r, 4000));
await page.evaluate((h) => { location.hash = h; }, cardHash);
await new Promise(r => setTimeout(r, 28000));
await page.screenshot({ path: shotPrefix + '-card.png' });

async function setField(label, value) {
  const info = await page.evaluate((lbl) => {
    const labs = Array.from(document.querySelectorAll('label.t-label, .t-label'));
    const lab = labs.find(e => (e.innerText || '').trim() === lbl && e.offsetWidth > 0);
    if (!lab) return { found: false };
    const wrap = lab.closest('.base-edit') || lab.parentElement;
    const input = wrap ? wrap.querySelector('input, textarea, [contenteditable]') : null;
    if (!input) return { found: false, html: wrap ? wrap.outerHTML.slice(0, 300) : null };
    return { found: true, id: input.id || '', cls: (input.className || '').toString().slice(0, 80), val: input.value };
  }, label);
  console.log('FIELD', label, JSON.stringify(info));
  if (!info.found) return false;
  const sel = info.id ? `#${CSS.escape(info.id)}` : null;
  const handle = sel ? await page.$(sel) : null;
  if (handle) {
    await handle.click({ clickCount: 3 });
    await handle.type(value, { delay: 20 });
  } else {
    // fallback: find input inside the label's edit container
    await page.evaluate((lbl, val) => {
      const labs = Array.from(document.querySelectorAll('label.t-label'));
      const lab = labs.find(e => (e.innerText || '').trim() === lbl && e.offsetWidth > 0);
      const wrap = lab && (lab.closest('.base-edit') || lab.parentElement);
      const input = wrap && wrap.querySelector('input');
      if (input) { input.focus(); input.value = val; input.dispatchEvent(new Event('input', { bubbles: true })); input.dispatchEvent(new Event('change', { bubbles: true })); input.blur(); }
    }, label, value);
  }
  // trigger blur by clicking elsewhere
  await page.mouse.click(700, 500);
  await new Promise(r => setTimeout(r, 6000));
  return true;
}

reqs.length = 0;
await setField(fieldLabel, newValue);
await page.screenshot({ path: shotPrefix + '-edited.png' });
console.log('--- after edit, requests:');
for (const q of reqs.filter(x => /Insert|Update|Delete|Save|Entity/i.test(x.url))) {
  console.log('POST', q.url); console.log('   ', q.body.replace(/\s+/g, ' ').slice(0, 1500));
}
fs.writeFileSync(shotPrefix + '-reqs-edit.json', JSON.stringify(reqs, null, 1));

// revert
reqs.length = 0;
await setField(fieldLabel, revertValue);
await page.screenshot({ path: shotPrefix + '-reverted.png' });
console.log('--- after revert, requests:');
for (const q of reqs.filter(x => /Insert|Update|Delete|Save|Entity/i.test(x.url))) {
  console.log('POST', q.url); console.log('   ', q.body.replace(/\s+/g, ' ').slice(0, 1500));
}
fs.writeFileSync(shotPrefix + '-reqs-revert.json', JSON.stringify(reqs, null, 1));
await browser.close();
