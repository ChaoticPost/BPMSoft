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
// status input
const inpPos = await page.evaluate(() => {
  const ins=[...document.querySelectorAll('input')].filter(e=>e.offsetWidth>0&&(e.value==='DRAFT'||e.value==='ON_APPROVAL'||e.value==='PUBLISHED'||e.value==='ARCHIVED'));
  if(!ins.length) return null;
  const el=ins[0]; const r=el.getBoundingClientRect(); return {x:r.x+r.width/2,y:r.y+r.height/2,val:el.value};
});
console.log('status input:',JSON.stringify(inpPos));
if(!inpPos){ console.log('NO STATUS INPUT'); await browser.close(); process.exit(0); }
await page.mouse.click(inpPos.x,inpPos.y);
await new Promise(r=>setTimeout(r,4000));
// find option by text among ALL visible leaf elements (dropdown portal)
const optPos = await page.evaluate((t) => {
  const els=[...document.querySelectorAll('*')];
  const cands=els.filter(e=>e.children.length===0 && (e.innerText||'').trim()===t && e.offsetWidth>0);
  // prefer one inside overlay/dropdown (not the stage bar) - take last/topmost
  if(!cands.length) return null;
  const el=cands[cands.length-1]; const r=el.getBoundingClientRect();
  return {x:r.x+r.width/2,y:r.y+r.height/2,n:cands.length};
}, targetStatus);
console.log('opt:',JSON.stringify(optPos));
if(optPos){ await page.mouse.click(optPos.x,optPos.y); }
await new Promise(r=>setTimeout(r,3000));
// verify input value changed
const nowVal = await page.evaluate(() => {
  const ins=[...document.querySelectorAll('input')].filter(e=>e.offsetWidth>0&&(e.value==='DRAFT'||e.value==='ON_APPROVAL'||e.value==='PUBLISHED'||e.value==='ARCHIVED'));
  return ins.map(e=>e.value);
});
console.log('status vals now:',JSON.stringify(nowVal));
await page.screenshot({path:shotPrefix+'-edited.png'});
// click Сохранить
const savePos = await page.evaluate(() => {
  const els=[...document.querySelectorAll('.t-btn-wrapper,button,a,[role=button]')];
  const el=els.find(e=>(e.innerText||'').trim()==='Сохранить' && e.offsetWidth>0);
  if(!el) return null; const r=el.getBoundingClientRect(); return {x:r.x+r.width/2,y:r.y+r.height/2};
});
console.log('save:',JSON.stringify(savePos));
if(savePos){ await page.mouse.click(savePos.x,savePos.y); }
await new Promise(r=>setTimeout(r,15000));
await page.screenshot({path:shotPrefix+'-saved.png'});
const dump=await page.evaluate(()=>({url:location.href,text:(document.body.innerText||'').replace(/\s+/g,' ').slice(0,5000)}));
fs.writeFileSync(shotPrefix+'.json',JSON.stringify(dump,null,1));
console.log('TEXT:',dump.text.slice(0,2200));
fs.writeFileSync(shotPrefix+'-reqs.json',JSON.stringify(reqs.slice(-80),null,1));
await browser.close();
