import puppeteer from 'puppeteer';
import fs from 'fs';
import {boot} from './filterkit.mjs';
const state=JSON.parse(fs.readFileSync('/tmp/bpmsoft-supervisor.state.json','utf8'));
const OUT='/Users/daria/Code/Projects/BPMSoft/docs/pr13-dashboards/evidence/fix9-closeout-2026-12-25';
const browser=await puppeteer.launch({headless:true,args:['--no-sandbox','--disable-blink-features=AutomationControlled','--window-size=1600,1000'],defaultViewport:{width:1600,height:1000}});
const page=await browser.newPage(); page.setDefaultTimeout(180000);
const resps=[];
page.on('response',async res=>{const u=res.url();if(u.includes('SyncReply/SelectQuery')){let t='';try{t=await res.text();}catch{}resps.push({status:res.status(),len:t.length,hasPeriod:t.includes('ChuCohortPeriod'),periods:[...new Set((t.match(/ChuCohortPeriod":"(2026-\d\d-01)/g)||[]))].slice(0,6),ids:(t.match(/"Id":"[0-9a-f-]{36}/g)||[]).length,snip:t.slice(0,200)});}});
await boot(page,state);
await new Promise(r=>setTimeout(r,9000));
await page.evaluate(()=>{const b=document.getElementById('view-button-GridDataView-wrapperEl');b&&b.dispatchEvent(new MouseEvent('click',{bubbles:true}));});
await new Promise(r=>setTimeout(r,6000));
resps.length=0;
await page.evaluate(()=>{const b=document.getElementById('view-button-AnalyticsDataView-wrapperEl');b&&b.dispatchEvent(new MouseEvent('click',{bubbles:true}));});
await new Promise(r=>setTimeout(r,45000));
console.log('RESPONSES:',resps.length);
resps.forEach((r,i)=>console.log(i,'status',r.status,'len',r.len,'hasPeriod',r.hasPeriod,'periods',JSON.stringify(r.periods),'ids',r.ids));
// dashboard DOM text: widget captions + any numbers
const dom=await page.evaluate(()=>{
  const texts=[];
  document.querySelectorAll('div,span').forEach(e=>{
    const t=(e.innerText||'').trim();
    if(t&&t.length<120&&/%|R-\d|Активац|когорт|Контроль/i.test(t))texts.push(t.replace(/\s+/g,' '));
  });
  return [...new Set(texts)].slice(0,60);
});
console.log('DOM:',JSON.stringify(dom,null,0).slice(0,4000));
fs.writeFileSync(OUT+'/filter_range_resp_status.json',JSON.stringify(resps,null,1));
await browser.close();
