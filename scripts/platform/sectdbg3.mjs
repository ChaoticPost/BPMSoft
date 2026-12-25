import puppeteer from 'puppeteer';
import fs from 'fs';
import {boot,BASE,SECTION_HASH} from './filterkit.mjs';
const state=JSON.parse(fs.readFileSync('/tmp/bpmsoft-supervisor.state.json','utf8'));
const browser=await puppeteer.launch({headless:true,args:['--no-sandbox','--disable-blink-features=AutomationControlled','--window-size=1600,1000'],defaultViewport:{width:1600,height:1000}});
const page=await browser.newPage(); page.setDefaultTimeout(120000);
const hits=[];
page.on('request',req=>{const pd=req.postData()||'';if(pd.includes('ChuPromoCohortStat'))hits.push({t:'req',pd:pd.slice(0,600)});});
page.on('response',async res=>{const u=res.url();if(u.includes('SyncReply/SelectQuery')){let t='';try{t=await res.text();}catch{}if(t.includes('ChuPromoCohortStat')||t.includes('ChuCohortPeriod'))hits.push({t:'resp',s:res.status(),b:t.slice(0,800)});}});
await boot(page,state);
await page.goto(BASE+'/Nui/ViewModule.aspx'+SECTION_HASH,{waitUntil:'domcontentloaded'});
await new Promise(r=>setTimeout(r,30000));
// scroll grid area to trigger row load
await page.evaluate(()=>{const g=document.getElementById('ChuPromoCohortStat7386c037SectionDataGridGrid-wrap');if(g)g.scrollTop=9999;const c=document.querySelector('.grid-dataview-container-wrapClass');if(c)c.scrollTop=9999;});
await new Promise(r=>setTimeout(r,8000));
const rows=await page.evaluate(()=>{
  const els=Array.from(document.querySelectorAll('#ChuPromoCohortStat7386c037SectionDataGridGrid-wrap tr, .grid-row, [class*=grid] [class*=row]'));
  return els.map(e=>(e.innerText||'').replace(/\s+/g,' ').slice(0,100)).filter(Boolean).slice(0,15);
});
console.log('ROWS:',JSON.stringify(rows,null,1));
console.log('HITS:',hits.length);
hits.forEach(h=>console.log(h.t,h.s||'',(h.pd||h.b||'').slice(0,300)));
await page.screenshot({path:'/tmp/sectdbg3.png'});
await browser.close();
