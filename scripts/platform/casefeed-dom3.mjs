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
const res = await page.evaluate(() => {
  // all leaf-ish visible elements in the dashboard header zone y 100-260
  const out=[];
  const all=[...document.querySelectorAll('body *')];
  for(const e of all){
    const r=e.getBoundingClientRect();
    if(r.y<100||r.y>280||r.width<2) continue;
    const t=(e.innerText||'').replace(/\s+/g,' ').trim();
    if(!t||t.length>80) continue;
    if(e.children.length>3) continue;
    out.push({t:t.slice(0,60),tag:e.tagName,cls:(e.className||'').toString().slice(0,90),x:Math.round(r.x),y:Math.round(r.y),w:Math.round(r.width),h:Math.round(r.height)});
  }
  return out.slice(0,80);
});
for(const e of res) console.log(JSON.stringify(e));
await browser.close();
