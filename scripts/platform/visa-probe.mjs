import puppeteer from 'puppeteer';
import fs from 'fs';
const [, , stateFile, hash, shotPrefix, waitSec='20'] = process.argv;
const BASE = 'https://study-mirea389.cloudbpm.ru';
const state = JSON.parse(fs.readFileSync(stateFile, 'utf8'));
const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox','--disable-blink-features=AutomationControlled','--window-size=1600,1000'], defaultViewport:{width:1600,height:1000}});
const page = await browser.newPage();
page.setDefaultTimeout(120000);
const reqs=[];
page.on('request', r => { const u=r.url(); if(/ServiceModel|DataService|rest\//.test(u) && r.method()==='POST') reqs.push({url:u.replace(BASE,''),body:(r.postData()||'').slice(0,500)}); });
page.on('response', async r => { const u=r.url(); if(/ServiceModel|DataService|rest\//.test(u) && r.request().method()==='POST') { try{ const t=await r.text(); if(t.length<2000) reqs.push({resp:u.replace(BASE,'').slice(0,120),status:r.status(),body:t.slice(0,300)});}catch(e){} } });
await page.setCookie(...state.cookies);
await page.goto(BASE + '/Nui/ViewModule.aspx', { waitUntil: 'domcontentloaded' });
await page.evaluate((entries) => { for (const {name,value} of entries) localStorage.setItem(name,value); }, state.origins[0].localStorage);
await page.reload({ waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => document.body.innerText.length>100, { timeout: 120000 });
await new Promise(r=>setTimeout(r,5000));
await page.evaluate((h)=>{location.hash=h;}, hash);
await new Promise(r=>setTimeout(r,parseInt(waitSec)*1000));
// dump labeled controls state
const fields = await page.evaluate(() => {
  const out=[];
  document.querySelectorAll('[class*=label], [class*=caption], label').forEach(l=>{
    const t=(l.innerText||'').trim();
    if(!t||t.length>40||l.offsetWidth===0) return;
    const wrap=l.closest('[class*=control],[class*=field],[class*=editor],div');
    const inp=wrap?wrap.querySelector('input,textarea,[contenteditable],[class*=dropdown],[class*=lookup]'):null;
    out.push({label:t.slice(0,40), disabled: inp? (inp.disabled||inp.getAttribute('aria-disabled')||inp.className.includes('disabled')) : 'noinput', cls:(inp?(inp.className||'').toString().slice(0,60):'')});
  });
  return out.slice(0,60);
});
console.log('FIELDS:',JSON.stringify(fields));
// click Визы tab
const tab = await page.evaluate(() => {
  const els=[...document.querySelectorAll('*')];
  const el=els.find(e=>e.children.length===0 && (e.innerText||'').trim()==='Визы' && e.offsetWidth>0);
  if(!el) return {found:false};
  el.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true}));
  return {found:true,tag:el.tagName,cls:(el.className||'').toString().slice(0,60)};
});
console.log('tab:',JSON.stringify(tab));
await new Promise(r=>setTimeout(r,8000));
await page.screenshot({path:shotPrefix+'-visas.png'});
const dump=await page.evaluate(()=>({url:location.href,text:(document.body.innerText||'').replace(/\s+/g,' ').slice(0,6000)}));
fs.writeFileSync(shotPrefix+'-visas.json',JSON.stringify(dump,null,1));
console.log('TEXT:',dump.text.slice(0,2500));
// dump buttons/links in visa area
const btns = await page.evaluate(() => [...document.querySelectorAll('button,a,[role=button],[class*=btn],[class*=button]')].map(e=>({t:(e.innerText||'').trim().slice(0,60),cls:(e.className||'').toString().slice(0,70),vis:e.offsetWidth>0})).filter(x=>x.t&&x.vis).slice(0,80));
console.log('BTNS:',JSON.stringify(btns));
fs.writeFileSync(shotPrefix+'-reqs.json',JSON.stringify(reqs.slice(-80),null,1));
await browser.close();
