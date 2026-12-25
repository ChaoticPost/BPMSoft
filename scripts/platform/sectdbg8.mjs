import puppeteer from 'puppeteer';
import fs from 'fs';
import {boot,BASE,SECTION_HASH} from './filterkit.mjs';
const state=JSON.parse(fs.readFileSync('/tmp/bpmsoft-supervisor.state.json','utf8'));
const browser=await puppeteer.launch({headless:true,args:['--no-sandbox','--disable-blink-features=AutomationControlled','--window-size=1600,1000'],defaultViewport:{width:1600,height:1000}});
const page=await browser.newPage(); page.setDefaultTimeout(120000);
const errs=[];
page.on('console',m=>{if(['error','warning'].includes(m.type()))errs.push(m.type()+': '+m.text().slice(0,300));});
page.on('pageerror',e=>errs.push('PAGEERROR: '+String(e).slice(0,400)));
page.on('requestfailed',r=>errs.push('REQFAIL: '+r.url().slice(-80)+' '+(r.failure()||{}).errorText));
await boot(page,state);
await page.goto(BASE+'/Nui/ViewModule.aspx'+SECTION_HASH,{waitUntil:'domcontentloaded'});
await new Promise(r=>setTimeout(r,35000));
// try clicking GridDataView button to force view init
await page.evaluate(()=>{const b=document.getElementById('view-button-GridDataView-wrapperEl');if(b)b.dispatchEvent(new MouseEvent('click',{bubbles:true}));});
await new Promise(r=>setTimeout(r,12000));
const rows=await page.evaluate(()=>{
  const els=Array.from(document.querySelectorAll('#ChuPromoCohortStat7386c037SectionDataGridGrid-wrap tr, #ChuPromoCohortStat7386c037SectionDataGridGrid-wrap [class*=row]'));
  return els.map(e=>(e.innerText||'').replace(/\s+/g,' ').slice(0,90)).filter(x=>x.length>3).slice(0,12);
});
console.log('ROWS:',JSON.stringify(rows));
console.log('ERRS:',errs.length);
errs.slice(0,20).forEach(e=>console.log(e));
await page.screenshot({path:'/tmp/sectdbg8.png'});
await browser.close();
