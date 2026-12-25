import puppeteer from 'puppeteer';
import fs from 'fs';
const [, , stateFile, hash, shotPrefix, targetStatus] = process.argv;
const BASE = 'https://study-mirea389.cloudbpm.ru';
const state = JSON.parse(fs.readFileSync(stateFile, 'utf8'));
const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox','--disable-blink-features=AutomationControlled','--window-size=1600,1000'], defaultViewport:{width:1600,height:1000}});
const page = await browser.newPage();
page.setDefaultTimeout(120000);
const reqs=[];
page.on('request', r => { const u=r.url(); if(/ServiceModel|DataService|rest\//.test(u) && r.method()==='POST') reqs.push({url:u.replace(BASE,''),body:(r.postData()||'').slice(0,800)}); });
page.on('response', async r => { const u=r.url(); if(/ServiceModel|DataService|rest\//.test(u) && r.request().method()==='POST'){ try{const t=await r.text(); reqs.push({resp:u.replace(BASE,'').slice(0,140),status:r.status(),body:t.slice(0,500)});}catch(e){} } });
await page.setCookie(...state.cookies);
await page.goto(BASE + '/Nui/ViewModule.aspx', { waitUntil: 'domcontentloaded' });
await page.evaluate((entries) => { for (const {name,value} of entries) localStorage.setItem(name,value); }, state.origins[0].localStorage);
await page.reload({ waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => document.body.innerText.length>100, { timeout: 120000 });
await new Promise(r=>setTimeout(r,5000));
await page.evaluate((h)=>{location.hash=h;}, hash);
await new Promise(r=>setTimeout(r,25000));
// click the lookup right icon for ChuStatus
const iconPos = await page.evaluate(() => {
  const ic=document.querySelector('[id*=ChuStatus][id*=right-icon]');
  if(!ic) return null;
  const r=ic.getBoundingClientRect(); return {x:r.x+r.width/2,y:r.y+r.height/2,id:ic.id.slice(0,80)};
});
console.log('icon:',JSON.stringify(iconPos));
if(iconPos){ await page.mouse.click(iconPos.x,iconPos.y); }
await new Promise(r=>setTimeout(r,5000));
await page.screenshot({path:shotPrefix+'-popup.png'});
// dump popup candidates
const pops = await page.evaluate(() => {
  const out=[];
  document.querySelectorAll('[class*=popup],[class*=Popup],[class*=dropdown],[class*=Dropdown],[class*=overlay],[class*=Overlay],[class*=window],[class*=Window],[class*=lookup] *').forEach(e=>{
    const t=(e.innerText||'').trim().replace(/\s+/g,' ');
    if(t&&t.length<300&&e.offsetWidth>0&&e.children.length<=6) out.push({tag:e.tagName,cls:(e.className||'').toString().slice(0,80),text:t.slice(0,150)});
  });
  return out.slice(0,50);
});
console.log('POPS:',JSON.stringify(pops,null,0).slice(0,5000));
// try click option text anywhere visible
const optPos = await page.evaluate((t) => {
  const els=[...document.querySelectorAll('*')];
  const cands=els.filter(e=>e.children.length===0 && (e.innerText||'').trim()===t && e.offsetWidth>0);
  if(!cands.length) return null;
  // choose candidate with largest y (dropdown usually below) or inside popup container
  const el=cands.sort((a,b)=>b.getBoundingClientRect().y-a.getBoundingClientRect().y)[0];
  const r=el.getBoundingClientRect(); return {x:r.x+r.width/2,y:r.y+r.height/2,n:cands.length};
}, targetStatus);
console.log('opt:',JSON.stringify(optPos));
if(optPos){ await page.mouse.click(optPos.x,optPos.y); }
await new Promise(r=>setTimeout(r,3000));
const vals = await page.evaluate(() => [...document.querySelectorAll('[id*=ChuStatus] input, [id*=ChuStatus] a, [id*=ChuStatus] .base-edit-link')].map(e=>({v:e.value||(e.innerText||'').trim()})));
console.log('status ctrl:',JSON.stringify(vals));
await page.screenshot({path:shotPrefix+'-set.png'});
// click Сохранить if present
const savePos = await page.evaluate(() => {
  const el=[...document.querySelectorAll('.t-btn-wrapper,button,a,[role=button]')].find(e=>(e.innerText||'').trim()==='Сохранить' && e.offsetWidth>0);
  if(!el) return null; const r=el.getBoundingClientRect(); return {x:r.x+r.width/2,y:r.y+r.height/2};
});
console.log('save:',JSON.stringify(savePos));
if(savePos){ await page.mouse.click(savePos.x,savePos.y); }
await new Promise(r=>setTimeout(r,15000));
await page.screenshot({path:shotPrefix+'-saved.png'});
const dump=await page.evaluate(()=>({url:location.href,text:(document.body.innerText||'').replace(/\s+/g,' ').slice(0,5000)}));
fs.writeFileSync(shotPrefix+'.json',JSON.stringify(dump,null,1));
console.log('TEXT:',dump.text.slice(0,2000));
fs.writeFileSync(shotPrefix+'-reqs.json',JSON.stringify(reqs.slice(-80),null,1));
await browser.close();
