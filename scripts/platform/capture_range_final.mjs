import puppeteer from 'puppeteer';
import fs from 'fs';
import {boot} from './filterkit.mjs';
const state=JSON.parse(fs.readFileSync('/tmp/bpmsoft-supervisor.state.json','utf8'));
const OUT='/Users/daria/Code/Projects/BPMSoft/docs/pr13-dashboards/evidence/fix9-closeout-2026-12-25';
const browser=await puppeteer.launch({headless:true,args:['--no-sandbox','--disable-blink-features=AutomationControlled','--window-size=1600,1000'],defaultViewport:{width:1600,height:1000}});
const page=await browser.newPage(); page.setDefaultTimeout(180000);
const cap=[];
page.on('request',req=>{const u=req.url();if(u.includes('SyncReply/SelectQuery')){const pd=req.postData()||'';if(pd.includes('ChuPromoCohortStat'))cap.push({t:'req',body:pd});}});
page.on('response',async res=>{const u=res.url();if(u.includes('SyncReply/SelectQuery')){try{const t=await res.text();if(t.includes('ChuCohortPeriod'))cap.push({t:'resp',body:t});}catch{}}});
await boot(page,state);
await new Promise(r=>setTimeout(r,9000));
// force grid view first so dashboard widgets are not yet instantiated
await page.evaluate(()=>{const b=document.getElementById('view-button-GridDataView-wrapperEl');b&&b.dispatchEvent(new MouseEvent('click',{bubbles:true}));});
await new Promise(r=>setTimeout(r,6000));
cap.length=0;
await page.evaluate(()=>{const b=document.getElementById('view-button-AnalyticsDataView-wrapperEl');b&&b.dispatchEvent(new MouseEvent('click',{bubbles:true}));});
// wait until we have several responses or 60s
const t0=Date.now();
while(Date.now()-t0<60000){
  const nres=cap.filter(c=>c.t==='resp').length;
  if(nres>=8)break;
  await new Promise(r=>setTimeout(r,2000));
}
console.log('CAPTURED req:',cap.filter(c=>c.t==='req').length,'resp:',cap.filter(c=>c.t==='resp').length);
// analyze responses for cohort periods
const perSummary=[];
cap.filter(c=>c.t==='resp').forEach((c,i)=>{
  const periods=[...new Set((c.body.match(/ChuCohortPeriod":"(2026-\d\d-01)/g)||[]))];
  const rows=(c.body.match(/"Id":"[0-9a-f-]{36}/g)||[]).length;
  perSummary.push({i,periods:periods.map(p=>p.slice(15,25)),rows,len:c.body.length});
});
console.log(JSON.stringify(perSummary,null,1));
fs.writeFileSync(OUT+'/filter_range_netlog_full.json',JSON.stringify(cap,null,1));
await page.screenshot({path:OUT+'/fix9-closeout-11b-filter-range-dashboard.png'});
await browser.close();
