import puppeteer from 'puppeteer';
import fs from 'fs';
import {boot,ensureFilterEdit,applyFilter} from './filterkit.mjs';
const state=JSON.parse(fs.readFileSync('/tmp/bpmsoft-supervisor.state.json','utf8'));
const OUT='/Users/daria/Code/Projects/BPMSoft/docs/pr13-dashboards/evidence/fix9-closeout-2026-12-25';
const browser=await puppeteer.launch({headless:true,args:['--no-sandbox','--disable-blink-features=AutomationControlled','--window-size=1600,1000'],defaultViewport:{width:1600,height:1000}});
const page=await browser.newPage(); page.setDefaultTimeout(180000);
const resps=[];const reqs=[];
page.on('request',req=>{const pd=req.postData()||'';if(pd.includes('ChuPromoCohortStat')&&pd.includes('SelectQuery'))reqs.push(pd);});
page.on('response',async res=>{const u=res.url();if(u.includes('SyncReply/SelectQuery')){let t='';try{t=await res.text();}catch{}resps.push(t);}});
await boot(page,state);
const ready=await ensureFilterEdit(page);
console.log('ready:',ready);
// set ALL compare nodes to EQUAL 2026-11-01
const setRes=await page.evaluate(()=>{
  const c=Ext.getCmp('filteredit');
  const items=(c.items.items||c.items.getRange&&c.items.getRange()||[]);
  const fe=items.find(i=>/FilterEdit/.test(i.xtype||i.$className||''));
  if(!fe)return {err:'nofe'};
  const fm=fe.filterManager;
  const nodes=[];
  const walk=(coll)=>{(coll||[]).forEach(k=>{if(/CompareFilter/.test(k.$className||''))nodes.push(k);if(k.collection&&k.collection.items)walk(k.collection.items);});};
  walk(fm.filters.collection.items);
  nodes.forEach(n=>{n.comparisonType=3;fm.provider.setRightExpressionValue(n,new Date('2026-11-01T00:00:00'),null,8);});
  return {n:nodes.length};
});
console.log('set:',JSON.stringify(setRes));
await applyFilter(page);
await new Promise(r=>setTimeout(r,9000));
const grid=await page.evaluate(()=>{const t=document.body.innerText;return {nov:/01\.11\.2026|ноябр/i.test(t),oct:/01\.10\.2026|октябр/i.test(t),dec:/01\.12\.2026|декабр/i.test(t)};});
console.log('GRID:',JSON.stringify(grid));
// switch to dashboard, capture chart bodies
resps.length=0;reqs.length=0;
await page.evaluate(()=>{const b=document.getElementById('view-button-AnalyticsDataView-wrapperEl');b&&b.dispatchEvent(new MouseEvent('click',{bubbles:true}));});
await new Promise(r=>setTimeout(r,45000));
console.log('REQS:',reqs.length,'RESPS:',resps.length);
const slim=resps.map((t,i)=>{
  try{const j=JSON.parse(t);const rows=j.rows||[];return {i,len:t.length,cols:Object.keys(j.rowConfig||{}).join(','),months:rows.map(x=>x.Month).filter(m=>m!==undefined),rowCount:rows.length,hasPeriod:t.includes('ChuCohortPeriod')};}catch{return {i,len:t.length,parseErr:true};}
});
console.log(JSON.stringify(slim,null,1));
// check request filters carried EQUAL nov
const f0=reqs[0]||'';
console.log('REQ0 has Nov filter:',f0.includes('2026-11-01'), 'comparisonType count:',(f0.match(/comparisonType/g)||[]).length);
fs.writeFileSync(OUT+'/filter_equal_chart_bodies.json',JSON.stringify(resps,null,1));
fs.writeFileSync(OUT+'/filter_equal_netlog.json',JSON.stringify(reqs,null,1));
await page.screenshot({path:OUT+'/fix9-closeout-10b-filter-one-month-dashboard.png'});
await browser.close();
