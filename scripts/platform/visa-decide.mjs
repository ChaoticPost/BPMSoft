import puppeteer from 'puppeteer';
import fs from 'fs';
const [, , stateFile, hash, shotPrefix, action, waitSec='15'] = process.argv;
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
// click Визы tab LI
const tab = await page.evaluate(() => {
  const lis=[...document.querySelectorAll('.ts-tabpanel-items li, .ts-tabpanel-items *')];
  const el=lis.find(e=>(e.innerText||'').trim()==='Визы' && e.offsetWidth>0);
  if(!el) return {found:false};
  el.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true}));
  return {found:true,tag:el.tagName,cls:(el.className||'').toString().slice(0,60)};
});
console.log('tab:',JSON.stringify(tab));
await new Promise(r=>setTimeout(r,10000));
await page.screenshot({path:shotPrefix+'-tab.png'});
const dump=await page.evaluate(()=>({text:(document.body.innerText||'').replace(/\s+/g,' ').slice(0,6000)}));
fs.writeFileSync(shotPrefix+'-tab.json',JSON.stringify(dump,null,1));
console.log('TEXT:',dump.text.slice(0,2200));
// find clickable visa row/detail
const visaEls = await page.evaluate(() => {
  const out=[];
  document.querySelectorAll('a,button,[role=button],.t-btn-wrapper,li,tr,[class*=visa],[class*=item],[class*=grid] *').forEach(e=>{
    const t=(e.innerText||'').trim().replace(/\s+/g,' ');
    if(t && t.length<160 && e.offsetWidth>0 && e.children.length<=5 && /виз|соглас|PR12|To set|Positive|Negative|Одобр|Отклон/i.test(t)) out.push({tag:e.tagName,cls:(e.className||'').toString().slice(0,70),text:t.slice(0,120)});
  });
  return out.slice(0,60);
});
console.log('VISAELS:',JSON.stringify(visaEls,null,0).slice(0,4000));
fs.writeFileSync(shotPrefix+'-reqs1.json',JSON.stringify(reqs.slice(-60),null,1));
await browser.close();
