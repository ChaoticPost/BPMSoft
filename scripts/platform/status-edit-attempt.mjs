import puppeteer from 'puppeteer';
import fs from 'fs';
const [, , stateFile, hash, shotPrefix, targetStatus] = process.argv;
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
await page.screenshot({path:shotPrefix+'-before.png'});
// find the status input (value DRAFT) and click it
const inpPos = await page.evaluate(() => {
  const ins=[...document.querySelectorAll('input')].filter(e=>e.offsetWidth>0&&(e.value==='DRAFT'||e.value==='ON_APPROVAL'||e.value==='PUBLISHED'));
  if(!ins.length) return null;
  const el=ins[0]; const r=el.getBoundingClientRect();
  // also report nearby label
  let lab=''; let p=el; for(let i=0;i<6&&p;i++){p=p.parentElement; const l=p&&p.querySelector('.t-label,label'); if(l){lab=(l.innerText||'').trim();break;}}
  return {x:r.x+r.width/2,y:r.y+r.height/2,val:el.value,label:lab,ro:el.readOnly,cls:(el.className||'').slice(0,60)};
});
console.log('status input:',JSON.stringify(inpPos));
if(inpPos){ await page.mouse.click(inpPos.x,inpPos.y); }
await new Promise(r=>setTimeout(r,4000));
await page.screenshot({path:shotPrefix+'-dropdown.png'});
// dump dropdown options
const opts = await page.evaluate(() => {
  const out=[];
  document.querySelectorAll('[class*=dropdown] *,[class*=popup] *,[class*=overlay] *,[class*=listbox] *,[role=option],[role=listbox] *').forEach(e=>{
    const t=(e.innerText||'').trim();
    if(t&&t.length<40&&e.offsetWidth>0&&e.children.length===0) out.push({tag:e.tagName,cls:(e.className||'').toString().slice(0,60),text:t});
  });
  return out.slice(0,40);
});
console.log('OPTS:',JSON.stringify(opts));
// click target status option
const optPos = await page.evaluate((t) => {
  const els=[...document.querySelectorAll('*')];
  const el=els.find(e=>e.children.length===0 && (e.innerText||'').trim()===t && e.offsetWidth>0);
  if(!el) return null; const r=el.getBoundingClientRect(); return {x:r.x+r.width/2,y:r.y+r.height/2,tag:el.tagName};
}, targetStatus);
console.log('opt:',JSON.stringify(optPos));
if(optPos){ await page.mouse.click(optPos.x,optPos.y); }
await new Promise(r=>setTimeout(r,12000));
await page.screenshot({path:shotPrefix+'-after.png'});
const dump=await page.evaluate(()=>({url:location.href,text:(document.body.innerText||'').replace(/\s+/g,' ').slice(0,5000)}));
fs.writeFileSync(shotPrefix+'.json',JSON.stringify(dump,null,1));
console.log('TEXT:',dump.text.slice(0,2000));
fs.writeFileSync(shotPrefix+'-reqs.json',JSON.stringify(reqs.slice(-80),null,1));
await browser.close();
