import puppeteer from 'puppeteer';
import fs from 'fs';
import {boot,BASE,SECTION_HASH} from './filterkit.mjs';
const state=JSON.parse(fs.readFileSync('/tmp/bpmsoft-supervisor.state.json','utf8'));
const browser=await puppeteer.launch({headless:true,args:['--no-sandbox','--disable-blink-features=AutomationControlled','--window-size=1600,1000'],defaultViewport:{width:1600,height:1000}});
const page=await browser.newPage(); page.setDefaultTimeout(120000);
const cohortResps=[];
page.on('response',async res=>{const u=res.url();if(u.includes('SyncReply/SelectQuery')){let t='';try{t=await res.text();}catch{}if(t.includes('ChuCohortPeriod')||t.includes('ChuName')&&t.includes('rows'))cohortResps.push({s:res.status(),b:t.slice(0,2500)});}});
await boot(page,state);
await page.goto(BASE+'/Nui/ViewModule.aspx'+SECTION_HASH,{waitUntil:'domcontentloaded'});
// poll up to 90s for grid rows
let rows=[];
for(let i=0;i<18;i++){
  await new Promise(r=>setTimeout(r,5000));
  rows=await page.evaluate(()=>{
    const els=Array.from(document.querySelectorAll('#ChuPromoCohortStat7386c037SectionDataGridGrid-wrap [class*=row], #ChuPromoCohortStat7386c037SectionDataGridGrid-wrap tr'));
    return els.map(e=>(e.innerText||'').replace(/\s+/g,' ').slice(0,90)).filter(x=>x.length>3);
  });
  if(rows.length>2)break;
  // nudge scroll
  await page.evaluate(()=>{const c=document.querySelector('.grid-dataview-container-wrapClass');if(c)c.scrollTop=c.scrollHeight;});
}
console.log('ROWS after wait:',JSON.stringify(rows.slice(0,10)));
console.log('cohort responses:',cohortResps.length);
cohortResps.forEach((r,i)=>console.log('CR'+i,r.s,r.b.slice(0,200)));
await page.screenshot({path:'/tmp/sectdbg6.png'});
await browser.close();
