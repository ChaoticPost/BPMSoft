import puppeteer from 'puppeteer';
import fs from 'fs';
const state = JSON.parse(fs.readFileSync('/tmp/bpmsoft-supervisor.state.json','utf8'));
const BASE='https://study-mirea389.cloudbpm.ru';
const OUT='/Users/daria/Code/Projects/BPMSoft/docs/pr13-dashboards/evidence/fix9-closeout-2026-12-25';
const browser=await puppeteer.launch({headless:true,args:['--no-sandbox','--disable-blink-features=AutomationControlled','--window-size=1600,1400'],defaultViewport:{width:1600,height:1400}});
const page=await browser.newPage(); page.setDefaultTimeout(120000);
await page.setCookie(...state.cookies);
await page.goto(BASE+'/Nui/ViewModule.aspx',{waitUntil:'domcontentloaded'});
await page.evaluate((e)=>{for(const {name,value} of e)localStorage.setItem(name,value)},state.origins[0].localStorage);
await page.reload({waitUntil:'domcontentloaded'});
await page.waitForFunction(()=>document.body.innerText.length>200,{timeout:120000});
await new Promise(r=>setTimeout(r,5000));
await page.evaluate(()=>{location.hash='#SectionModuleV2/ChuPromoCohortStat7386c037Section'});
await new Promise(r=>setTimeout(r,16000));
// click first grid row to open card
const rowInfo=await page.evaluate(()=>{
  const rows=Array.from(document.querySelectorAll('[class*=grid] [class*=row], .ts-grid-row, [data-item-id], [class*=listed-grid] tr'));
  const vis=rows.filter(e=>e.offsetWidth>0&&(e.innerText||'').includes('2026'));
  return vis.slice(0,5).map(e=>e.tagName+'.'+(e.className||'').toString().slice(0,60)+'::'+(e.innerText||'').slice(0,60).replace(/\n/g,'/'));
});
console.log('rows:',JSON.stringify(rowInfo));
// try double-click first data row
const clicked=await page.evaluate(()=>{
  const rows=Array.from(document.querySelectorAll('*')).filter(e=>e.offsetWidth>0&&(e.innerText||'').trim().startsWith('2026-')&&(e.innerText||'').length<200);
  if(!rows.length)return 'norow';
  const r=rows[rows.length-1];
  r.dispatchEvent(new MouseEvent('dblclick',{bubbles:true}));
  return 'dbl '+r.tagName+'.'+(r.className||'').toString().slice(0,50);
});
console.log('click:',clicked);
await new Promise(r=>setTimeout(r,8000));
console.log('hash:',await page.evaluate(()=>location.hash));
const card=await page.evaluate(()=>{
  const t=document.body.innerText;
  return {hasSave:/Сохранить/.test(t),snippet:t.slice(0,400)};
});
console.log(JSON.stringify(card).slice(0,500));
await page.screenshot({path:'/tmp/valcard.png'});
await browser.close();
