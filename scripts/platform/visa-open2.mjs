import puppeteer from 'puppeteer';
import fs from 'fs';
const [, , stateFile, hash, shotPrefix, waitSec='20'] = process.argv;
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
// wait for visa item to appear
await page.waitForFunction(() => document.querySelector('[class*=dashboard-container-item],[class*=ItemContainer-]'), {timeout:60000}).catch(()=>console.log('no visa item waited'));
await new Promise(r=>setTimeout(r,3000));
const cands = await page.evaluate(() => {
  const out=[];
  document.querySelectorAll('[class*=dashboard],[class*=Item],[class*=item],[class*=visa],[class*=Visa]').forEach(e=>{
    const t=(e.innerText||'').trim().replace(/\s+/g,' ');
    if(t&&t.length<200&&e.offsetWidth>0) out.push({tag:e.tagName,cls:(e.className||'').toString().slice(0,90),text:t.slice(0,100)});
  });
  return out.slice(0,40);
});
console.log('CANDS:',JSON.stringify(cands,null,0).slice(0,5000));
const pos = await page.evaluate(() => {
  const el=document.querySelector('.dashboard-container-item,[class*=ItemContainer-],[class*=dashboard-item]');
  if(!el) return null;
  const r=el.getBoundingClientRect(); return {x:r.x+r.width/2,y:r.y+r.height/2,cls:(el.className||'').slice(0,90)};
});
console.log('click:',JSON.stringify(pos));
if(pos){ await page.mouse.click(pos.x,pos.y); }
await new Promise(r=>setTimeout(r,parseInt(waitSec)*1000));
console.log('url:',await page.evaluate(()=>location.href));
await page.screenshot({path:shotPrefix+'.png'});
const dump=await page.evaluate(()=>({url:location.href,hash:location.hash,text:(document.body.innerText||'').replace(/\s+/g,' ').slice(0,6000)}));
fs.writeFileSync(shotPrefix+'.json',JSON.stringify(dump,null,1));
console.log('TEXT:',dump.text.slice(0,2500));
const btns = await page.evaluate(() => [...document.querySelectorAll('button,a,[role=button],.t-btn-wrapper,[class*=btn]')].map(e=>({t:(e.innerText||'').trim().slice(0,60),cls:(e.className||'').toString().slice(0,70),vis:e.offsetWidth>0})).filter(x=>x.t&&x.vis).slice(0,80));
console.log('BTNS:',JSON.stringify(btns));
fs.writeFileSync(shotPrefix+'-reqs.json',JSON.stringify(reqs.slice(-60),null,1));
await browser.close();
