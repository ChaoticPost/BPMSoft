import puppeteer from 'puppeteer';
import fs from 'fs';
const [, , stateFile, recordName, shotPrefix] = process.argv;
const BASE = 'https://study-mirea389.cloudbpm.ru';
const state = JSON.parse(fs.readFileSync(stateFile, 'utf8'));
const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox','--disable-blink-features=AutomationControlled','--window-size=1600,1000'], defaultViewport:{width:1600,height:1000}});
const page = await browser.newPage();
page.setDefaultTimeout(120000);
const reqs=[];
page.on('request', r => { const u=r.url(); if(/ServiceModel|DataService|rest\//.test(u) && r.method()==='POST') reqs.push({url:u.replace(BASE,''),body:(r.postData()||'').slice(0,400)}); });
await page.setCookie(...state.cookies);
await page.goto(BASE + '/Nui/ViewModule.aspx', { waitUntil: 'domcontentloaded' });
await page.evaluate((entries) => { for (const {name,value} of entries) localStorage.setItem(name,value); }, state.origins[0].localStorage);
await page.reload({ waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => document.body.innerText.includes('ProfIT'), { timeout: 120000 });
await new Promise(r=>setTimeout(r,6000));
// click ProfIT header via real mouse at its coords
const hdr = await page.evaluate(() => {
  const p=[...document.querySelectorAll('.p-panelmenu-panel')].find(e=>(e.innerText||'').trim().startsWith('ProfIT'));
  const h=p&&p.querySelector('.p-panelmenu-header'); if(!h) return null;
  const r=h.getBoundingClientRect(); return {x:r.x+r.width/2,y:r.y+r.height/2,expanded:h.getAttribute('aria-expanded')};
});
console.log('hdr',JSON.stringify(hdr));
if(hdr && hdr.expanded!=='true'){ await page.mouse.click(hdr.x,hdr.y); await new Promise(r=>setTimeout(r,4000)); }
const items = await page.evaluate(() => [...document.querySelectorAll('.nav-menu__item-title')].map(e=>(e.innerText||'').trim()).filter(Boolean));
console.log('nav titles:',JSON.stringify(items));
// click section item (LI) via real mouse
const secPos = await page.evaluate((t) => {
  const spans=[...document.querySelectorAll('.nav-menu__item-title')];
  const el=spans.find(e=>(e.innerText||'').trim()===t);
  if(!el) return null;
  const li=el.closest('li')||el; const r=li.getBoundingClientRect(); return {x:r.x+r.width/2,y:r.y+r.height/2};
}, 'Версии онлайн-тестов');
console.log('secPos',JSON.stringify(secPos));
if(secPos){ await page.mouse.click(secPos.x,secPos.y); }
await new Promise(r=>setTimeout(r,15000));
console.log('url1:',await page.evaluate(()=>location.href));
await page.screenshot({path:shotPrefix+'-list.png'});
const gridText = await page.evaluate(() => (document.body.innerText||'').replace(/\s+/g,' ').slice(0,3000));
console.log('GRID:',gridText.slice(0,1200));
// click record row: find element containing recordName inside grid
const recPos = await page.evaluate((t) => {
  const els=[...document.querySelectorAll('a,span,div,td')];
  const el=els.find(e=>e.children.length===0 && (e.innerText||'').trim()===t && e.offsetWidth>0)
        || els.find(e=>(e.innerText||'').trim()===t && e.offsetWidth>0 && (e.innerText||'').trim().length<150);
  if(!el) return null;
  const r=el.getBoundingClientRect(); return {x:r.x+r.width/2,y:r.y+r.height/2,tag:el.tagName};
}, recordName);
console.log('recPos',JSON.stringify(recPos));
if(recPos){ await page.mouse.click(recPos.x,recPos.y); }
await new Promise(r=>setTimeout(r,15000));
console.log('url2:',await page.evaluate(()=>location.href));
await page.screenshot({path:shotPrefix+'-card.png'});
const dump=await page.evaluate(()=>({url:location.href,hash:location.hash,text:(document.body.innerText||'').replace(/\s+/g,' ').slice(0,5000)}));
fs.writeFileSync(shotPrefix+'-card.json',JSON.stringify(dump,null,1));
console.log('TEXT:',dump.text.slice(0,1800));
fs.writeFileSync(shotPrefix+'-reqs.json',JSON.stringify(reqs.slice(-80),null,1));
await browser.close();
