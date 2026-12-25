import puppeteer from 'puppeteer';
import fs from 'fs';
import {boot,ensureFilterEdit,applyFilter} from './filterkit.mjs';
const state=JSON.parse(fs.readFileSync('/tmp/bpmsoft-supervisor.state.json','utf8'));
const OUT='/Users/daria/Code/Projects/BPMSoft/docs/pr13-dashboards/evidence/fix9-closeout-2026-12-25';
const log=[];
const L=(...a)=>{const s=a.join(' ');log.push(s);console.log(s);};
const browser=await puppeteer.launch({headless:true,args:['--no-sandbox','--disable-blink-features=AutomationControlled','--window-size=1600,1000'],defaultViewport:{width:1600,height:1000}});
const page=await browser.newPage(); page.setDefaultTimeout(180000);
const resps=[];const reqs=[];
page.on('request',req=>{const u=req.url();const pd=req.postData()||'';if(u.includes('SelectQuery')&&pd.includes('ChuPromoCohort'))reqs.push(pd);});
page.on('response',async res=>{const u=res.url();if(u.includes('SyncReply/SelectQuery')){let t='';try{t=await res.text();}catch{}resps.push(t);}});
await boot(page,state);
const ready=await ensureFilterEdit(page);
L('ready:',ready);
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
  return {n:nodes.length,cts:nodes.map(n=>n.comparisonType)};
});
L('set:',JSON.stringify(setRes));
const ap=await applyFilter(page);
L('apply:',ap);
await new Promise(r=>setTimeout(r,10000));
const grid=await page.evaluate(()=>{const t=document.body.innerText;const rows=Array.from(document.querySelectorAll('tr,[class*=grid] [class*=row]')).map(e=>(e.innerText||'').replace(/\s+/g,' ').slice(0,80)).filter(x=>/2026-1[012]/.test(x));return {nov:/01\.11\.2026|ноябр/i.test(t),oct:/01\.10\.2026|октябр/i.test(t),dec:/01\.12\.2026|декабр/i.test(t),sampleRows:rows.slice(0,8)};});
L('GRID:',JSON.stringify(grid));
resps.length=0;reqs.length=0;
await page.evaluate(()=>{const b=document.getElementById('view-button-AnalyticsDataView-wrapperEl');b&&b.dispatchEvent(new MouseEvent('click',{bubbles:true}));});
await new Promise(r=>setTimeout(r,45000));
L('REQS:',reqs.length,'RESPS:',resps.length);
// analyze each resp: entity rows vs aggregation
const slim=resps.map((t,i)=>{
  try{const j=JSON.parse(t);const rows=j.rows||[];const rc=Object.keys(j.rowConfig||{});
    const isAgg=rc.includes('yAxis');
    const periods=[...new Set(rows.map(r=>String(r.ChuCohortPeriod||'').slice(0,10)).filter(Boolean))];
    const months=[...new Set(rows.map(r=>r.Month).filter(m=>m!==undefined))];
    const names=rows.map(r=>r.ChuName).filter(Boolean);
    return {i,len:t.length,agg:isAgg,cols:rc.slice(0,8).join(','),rowCount:rows.length,periods,months,names:names.slice(0,6)};
  }catch(e){return {i,len:t.length,parseErr:true};}
});
L(JSON.stringify(slim,null,1));
// request filter check
reqs.forEach((r,i)=>{const hasNovE=/2026-11-01/.test(r);const hasCohort=/ChuCohortPeriod/.test(r);const agg=/yAxis|groupBy|aggregat/i.test(r);L('REQ'+i,'len',r.length,'nov',hasNovE,'cohortCol',hasCohort,'aggHint',agg,'qk',(r.match(/queryKind":(\d)/)||[])[1]);});
fs.writeFileSync(OUT+'/filter_equal_chart_bodies2.json',JSON.stringify(resps,null,1));
fs.writeFileSync(OUT+'/filter_equal_netlog2.json',JSON.stringify(reqs,null,1));
fs.writeFileSync('/tmp/equal_test_log.txt',log.join('\n'));
await page.screenshot({path:OUT+'/fix9-closeout-10b-filter-one-month-dashboard.png'});
await browser.close();
