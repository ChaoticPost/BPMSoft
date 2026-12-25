import puppeteer from 'puppeteer';
import fs from 'fs';
import {boot,BASE} from './filterkit.mjs';
const state=JSON.parse(fs.readFileSync('/tmp/bpmsoft-supervisor.state.json','utf8'));
const OUT='/Users/daria/Code/Projects/BPMSoft/docs/pr13-dashboards/evidence/fix9-closeout-2026-12-25';
const browser=await puppeteer.launch({headless:true,args:['--no-sandbox','--disable-blink-features=AutomationControlled','--window-size=1600,1200'],defaultViewport:{width:1600,height:1200}});
const page=await browser.newPage(); page.setDefaultTimeout(180000);
const cap=[];
page.on('response',async res=>{const u=res.url();if(u.includes('SyncReply/SelectQuery')){let t='';try{t=await res.text();}catch{}if(t.includes('yAxis')||t.includes('CohortMerge'))cap.push(t.slice(0,4000));}});
await boot(page,state);
await new Promise(r=>setTimeout(r,6000));
// open DashboardsModule and click "ProfIT. Контроль данных" tab
await page.evaluate(()=>{location.hash='#DashboardsModule';});
await page.waitForFunction(()=>document.body.innerText.includes('ProfIT.'),{timeout:120000});
await new Promise(r=>setTimeout(r,8000));
const clicked=await page.evaluate(()=>{
  const els=Array.from(document.querySelectorAll('li.ts-box-sizing, [class*=tab], a, span, div'));
  const el=els.find(e=>(e.innerText||'').trim()==='ProfIT. Контроль данных'&&e.getBoundingClientRect().width>0);
  if(!el)return false;
  (el.querySelector('a,div,span')||el).dispatchEvent(new MouseEvent('click',{bubbles:true}));
  return true;
});
console.log('clicked tab:',clicked);
await new Promise(r=>setTimeout(r,12000));
// scroll to bottom for lazy widgets
for(let i=0;i<12;i++){
  await page.evaluate(()=>{document.querySelectorAll('div').forEach(e=>{if(e.scrollHeight>e.clientHeight+80&&e.clientHeight>150)e.scrollTop=e.scrollHeight;});window.scrollTo(0,document.body.scrollHeight);});
  await new Promise(r=>setTimeout(r,1500));
}
await new Promise(r=>setTimeout(r,10000));
console.log('RESPONSES:',cap.length);
cap.forEach((t,i)=>{
  try{const j=JSON.parse(t);const rows=j.rows||[];const months=rows.map(r=>r.Month).filter(m=>m!==undefined);const ys=rows.map(r=>r.yAxis).filter(y=>y!==undefined);const names=rows.map(r=>r.ChuName).filter(Boolean);console.log('R'+i,'len',t.length,'months',JSON.stringify(months),'yAxis',JSON.stringify(ys),'names',JSON.stringify(names.slice(0,4)),'merge',t.includes('CohortMerge'));}catch(e){console.log('R'+i,'len',t.length,'unparsed',t.slice(0,120));}
});
// DOM check for merge widget captions
const dom=await page.evaluate(()=>{const t=document.body.innerText;return {r3:/Объединённая R-3/i.test(t),r4:/Объединённая R-4/i.test(t),ctrl:/Контроль данных/i.test(t)};});
console.log('DOM:',JSON.stringify(dom));
fs.writeFileSync(OUT+'/ctrl_dash_merge_responses.json',JSON.stringify(cap,null,1));
await page.screenshot({path:OUT+'/fix9-closeout-03-weighted-control.png'});
await browser.close();
