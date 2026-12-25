import puppeteer from 'puppeteer';
import fs from 'fs';
const [, , stateFile, hash, shotPrefix] = process.argv;
const BASE = 'https://study-mirea389.cloudbpm.ru';
const state = JSON.parse(fs.readFileSync(stateFile, 'utf8'));
const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox','--disable-blink-features=AutomationControlled','--window-size=1600,1000'], defaultViewport:{width:1600,height:1000}});
const page = await browser.newPage();
page.setDefaultTimeout(120000);
await page.setCookie(...state.cookies);
await page.goto(BASE + '/Nui/ViewModule.aspx', { waitUntil: 'domcontentloaded' });
await page.evaluate((entries) => { for (const {name,value} of entries) localStorage.setItem(name,value); }, state.origins[0].localStorage);
await page.reload({ waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => document.body.innerText.length>100, { timeout: 120000 });
await new Promise(r=>setTimeout(r,5000));
await page.evaluate((h)=>{location.hash=h;}, hash);
await new Promise(r=>setTimeout(r,25000));
// find case feed / stage elements
const dump = await page.evaluate(() => {
  const cand = [...document.querySelectorAll('[class*=stage],[class*=Stage],[class*=case],[class*=Case],[class*=feed],[class*=Feed],[class*=timeline],[class*=Timeline]')]
    .filter(e=>e.offsetWidth>0)
    .map(e=>({tag:e.tagName,cls:(e.className||'').toString().slice(0,120),txt:(e.innerText||'').replace(/\s+/g,' ').slice(0,120)}));
  // unique by cls
  const seen=new Set(); const uniq=[];
  for(const c of cand){const k=c.cls+c.txt.slice(0,30);if(!seen.has(k)){seen.add(k);uniq.push(c);}}
  return {url:location.href, count:cand.length, items:uniq.slice(0,60), text:(document.body.innerText||'').replace(/\s+/g,' ').slice(0,3000)};
});
fs.writeFileSync(shotPrefix+'.json',JSON.stringify(dump,null,1));
console.log('URL:',dump.url);
console.log('ITEMS:',dump.count);
for(const i of dump.items.slice(0,40)) console.log('-',i.tag,'|',i.cls,'|',i.txt);
console.log('TEXT:',dump.text.slice(0,1500));
await page.screenshot({path:shotPrefix+'.png'});
await browser.close();
