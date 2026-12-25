import puppeteer from 'puppeteer';
import fs from 'fs';
import {boot} from './filterkit.mjs';
const state=JSON.parse(fs.readFileSync('/tmp/bpmsoft-supervisor.state.json','utf8'));
const OUT='/Users/daria/Code/Projects/BPMSoft/docs/pr13-dashboards/evidence/fix9-closeout-2026-12-25';
const browser=await puppeteer.launch({headless:true,args:['--no-sandbox','--disable-blink-features=AutomationControlled','--window-size=1600,1200'],defaultViewport:{width:1600,height:1200}});
const page=await browser.newPage(); page.setDefaultTimeout(180000);
const cap=[];
page.on('request',req=>{const u=req.url();const pd=req.postData()||'';if(u.includes('SelectQuery')&&(pd.includes('CohortMerge')||pd.includes('CohortStat')))cap.push({t:'req',body:pd.slice(0,3000)});});
page.on('response',async res=>{const u=res.url();if(u.includes('SyncReply/SelectQuery')){let t='';try{t=await res.text();}catch{}if(t.includes('CohortMerge')||t.includes('ChuSamePeriodPercent')||t.includes('ChuNextPeriodPercent')||t.includes('yAxis'))cap.push({t:'resp',body:t.slice(0,6000)});}});
await boot(page,state);
await new Promise(r=>setTimeout(r,8000));
// go to dashboard view
await page.evaluate(()=>{const b=document.getElementById('view-button-AnalyticsDataView-wrapperEl');b&&b.dispatchEvent(new MouseEvent('click',{bubbles:true}));});
await new Promise(r=>setTimeout(r,15000));
// scroll dashboard to bottom in steps to trigger lazy widgets
for(let i=0;i<14;i++){
  await page.evaluate(()=>{
    const els=Array.from(document.querySelectorAll('div'));
    els.forEach(e=>{if(e.scrollHeight>e.clientHeight+80&&e.clientHeight>150){e.scrollTop=e.scrollHeight;}});
    window.scrollTo(0,document.body.scrollHeight);
  });
  await new Promise(r=>setTimeout(r,1800));
}
await new Promise(r=>setTimeout(r,12000));
console.log('CAPTURED:',cap.length);
const mergeReqs=cap.filter(c=>c.t==='req'&&c.body.includes('CohortMerge'));
const mergeResps=cap.filter(c=>c.t==='resp'&&c.body.includes('CohortMerge'));
console.log('merge reqs:',mergeReqs.length,'merge resps:',mergeResps.length);
mergeResps.forEach((c,i)=>{
  try{const j=JSON.parse(c.body);console.log('MERGE_RESP'+i,JSON.stringify(j.rows));}catch(e){console.log('MERGE_RESP'+i,'parse err',c.body.slice(0,200));}
});
// also list all resp summaries
cap.filter(c=>c.t==='resp').forEach((c,i)=>{
  try{const j=JSON.parse(c.body);const rows=j.rows||[];const hasMerge=c.body.includes('CohortMerge');const periods=rows.map(r=>String(r.ChuCohortPeriod||'').slice(0,10)).filter(Boolean);const months=rows.map(r=>r.Month).filter(m=>m!==undefined);const ys=rows.map(r=>r.yAxis).filter(y=>y!==undefined);console.log('R'+i,'merge',hasMerge,'cols',Object.keys(j.rowConfig||{}).slice(0,6).join(','),'months',JSON.stringify(months),'yAxis',JSON.stringify(ys),'periods',JSON.stringify([...new Set(periods)]));}catch{}
});
fs.writeFileSync(OUT+'/merge_widgets_netlog.json',JSON.stringify(cap,null,1));
await page.screenshot({path:OUT+'/fix9-closeout-03b-weighted-control-bottom.png',fullPage:false});
// also capture widget captions present in DOM
const caps=await page.evaluate(()=>{const t=document.body.innerText;return {hasMergeR3:/Контроль.*R-3|Объединённая R-3/i.test(t),hasMergeR4:/Объединённая R-4/i.test(t),has50:/50/.test(t)};});
console.log('DOMCAPS:',JSON.stringify(caps));
await browser.close();
