import puppeteer from 'puppeteer';
import fs from 'fs';
const [, , stateFile, hash, shotPrefix, btnText, waitSec='20', extraClick] = process.argv;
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
const item = await page.evaluate(() => {
  const el=document.querySelector('.dashboard-container-item');
  if(!el) return null; const r=el.getBoundingClientRect(); return {x:r.x+r.width/2,y:r.y+r.height/2};
});
if(item) await page.mouse.click(item.x,item.y);
await new Promise(r=>setTimeout(r,8000));
await page.screenshot({path:shotPrefix+'-before.png'});

// robust button finder: deepest visible element whose trimmed text equals target
const findPos = (t) => page.evaluate((target) => {
  const all=[...document.querySelectorAll('*')];
  const cand=all.filter(e=>{
    if(e.children.length>3) return false;
    const txt=(e.innerText||'').trim();
    if(txt!==target) return false;
    const r=e.getBoundingClientRect();
    return r.width>10 && r.height>10 && r.top>=0 && r.top<innerHeight;
  });
  if(!cand.length) return null;
  // prefer smallest area (the actual label), then click its clickable ancestor
  cand.sort((a,b)=>{const ra=a.getBoundingClientRect(),rb=b.getBoundingClientRect();return ra.width*ra.height-rb.width*rb.height;});
  let el=cand[0];
  // climb to clickable ancestor (button-like)
  for(let i=0;i<6 && el;i++){
    const tag=(el.tagName||'').toLowerCase();
    const cls=(el.className||'').toString();
    if(tag==='button'||tag==='a'||/btn|button/i.test(cls)) break;
    el=el.parentElement;
  }
  const r=(el||cand[0]).getBoundingClientRect();
  return {x:r.x+r.width/2,y:r.y+r.height/2,tag:(el||cand[0]).tagName,cls:((el||cand[0]).className||'').toString().slice(0,120)};
}, t);

let pos = await findPos(btnText);
console.log('btn:',JSON.stringify(pos));
if(pos){ await page.mouse.click(pos.x,pos.y); await new Promise(r=>setTimeout(r,6000)); await page.screenshot({path:shotPrefix+'-modal.png'}); }

if(extraClick){
  pos = await findPos(extraClick);
  console.log('extra btn:',JSON.stringify(pos));
  if(pos){ await page.mouse.click(pos.x,pos.y); }
}
await new Promise(r=>setTimeout(r,parseInt(waitSec)*1000));
await page.screenshot({path:shotPrefix+'-after.png'});
const dump=await page.evaluate(()=>({url:location.href,hash:location.hash,text:(document.body.innerText||'').replace(/\s+/g,' ').slice(0,6000)}));
fs.writeFileSync(shotPrefix+'.json',JSON.stringify(dump,null,1));
console.log('TEXT:',dump.text.slice(0,2500));
fs.writeFileSync(shotPrefix+'-reqs.json',JSON.stringify(reqs.slice(-80),null,1));
await browser.close();
