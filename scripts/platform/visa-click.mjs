import puppeteer from 'puppeteer';
import fs from 'fs';
const [, , stateFile, hash, shotPrefix, btnText, waitSec='20'] = process.argv;
const BASE = 'https://study-mirea389.cloudbpm.ru';
const state = JSON.parse(fs.readFileSync(stateFile, 'utf8'));
const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox','--disable-blink-features=AutomationControlled','--window-size=1600,1000'], defaultViewport:{width:1600,height:1000}});
const page = await browser.newPage();
page.setDefaultTimeout(120000);
const reqs=[];
page.on('request', r => { const u=r.url(); if(/ServiceModel|DataService|rest\//.test(u) && r.method()==='POST') reqs.push({url:u.replace(BASE,''),body:(r.postData()||'').slice(0,600)}); });
page.on('response', async r => { const u=r.url(); if(/ServiceModel|DataService|rest\//.test(u) && r.request().method()==='POST'){ try{const t=await r.text(); reqs.push({resp:u.replace(BASE,'').slice(0,140),status:r.status(),body:t.slice(0,400)});}catch(e){} } });
await page.setCookie(...state.cookies);
await page.goto(BASE + '/Nui/ViewModule.aspx', { waitUntil: 'domcontentloaded' });
await page.evaluate((entries) => { for (const {name,value} of entries) localStorage.setItem(name,value); }, state.origins[0].localStorage);
await page.reload({ waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => document.body.innerText.length>100, { timeout: 120000 });
await new Promise(r=>setTimeout(r,5000));
await page.evaluate((h)=>{location.hash=h;}, hash);
await new Promise(r=>setTimeout(r,25000));
await page.evaluate(() => {
  const el=[...document.querySelectorAll('.ts-tabpanel-items li')].find(e=>(e.innerText||'').trim()==='Визы');
  if(el) el.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true}));
});
await page.waitForFunction(() => document.querySelector('.dashboard-container-item'), {timeout:60000}).catch(()=>{});
await new Promise(r=>setTimeout(r,3000));
// click the visa item to reveal decision buttons if needed
const item = await page.evaluate(() => {
  const el=document.querySelector('.dashboard-container-item');
  if(!el) return null; const r=el.getBoundingClientRect(); return {x:r.x+r.width/2,y:r.y+r.height/2};
});
if(item) await page.mouse.click(item.x,item.y);
await new Promise(r=>setTimeout(r,8000));
await page.screenshot({path:shotPrefix+'-before.png'});
// find button by text and click
const pos = await page.evaluate((t) => {
  const els=[...document.querySelectorAll('.t-btn-wrapper,button,a,[role=button]')];
  const el=els.find(e=>(e.innerText||'').trim()===t && e.offsetWidth>0);
  if(!el) return null;
  const r=el.getBoundingClientRect(); return {x:r.x+r.width/2,y:r.y+r.height/2,cls:(el.className||'').slice(0,80)};
}, btnText);
console.log('btn:',JSON.stringify(pos));
if(pos){ await page.mouse.click(pos.x,pos.y); }
await new Promise(r=>setTimeout(r,parseInt(waitSec)*1000));
await page.screenshot({path:shotPrefix+'-after.png'});
const dump=await page.evaluate(()=>({url:location.href,hash:location.hash,text:(document.body.innerText||'').replace(/\s+/g,' ').slice(0,6000)}));
fs.writeFileSync(shotPrefix+'.json',JSON.stringify(dump,null,1));
console.log('TEXT:',dump.text.slice(0,2500));
fs.writeFileSync(shotPrefix+'-reqs.json',JSON.stringify(reqs.slice(-80),null,1));
await browser.close();
