import puppeteer from 'puppeteer';
import fs from 'fs';
import {boot,ensureFilterEdit,addRuleViaUI,applyFilter,BASE} from './filterkit.mjs';
const state=JSON.parse(fs.readFileSync('/tmp/bpmsoft-supervisor.state.json','utf8'));
const OUT='/Users/daria/Code/Projects/BPMSoft/docs/pr13-dashboards/evidence/fix9-closeout-2026-12-25';
const browser=await puppeteer.launch({headless:true,args:['--no-sandbox','--disable-blink-features=AutomationControlled','--window-size=1600,1000'],defaultViewport:{width:1600,height:1000}});
const page=await browser.newPage(); page.setDefaultTimeout(180000);
const resps=[];
page.on('response',async res=>{const u=res.url();if(u.includes('SyncReply/SelectQuery')){try{const t=await res.text();if(t.includes('rowConfig'))resps.push(t);}catch{}}});
function analyze(tag){
  const charts=[];const entities=[];
  for(const t of resps){
    try{const j=JSON.parse(t);const rc=j.rowConfig||{};const keys=Object.keys(rc);
      if(keys.includes('Year')&&keys.includes('Month')){charts.push({cols:keys,rows:(j.rows||[]).map(r=>({Y:r.Year,M:r.Month,V:r.yAxis}))});}
      else if(keys.includes('ChuName')){entities.push((j.rows||[]).length);}
    }catch(e){}
  }
  const allMonths=[...new Set(charts.flatMap(c=>c.rows.map(r=>r.M)))].sort();
  console.log(`== ${tag}: chartResponses=${charts.length} entityResponses=${entities.length} months=${JSON.stringify(allMonths)}`);
  charts.slice(0,12).forEach((c,i)=>console.log('  chart',i,'rows',c.rows.length,'months',[...new Set(c.rows.map(r=>r.M))].join(','),'sample',JSON.stringify(c.rows.slice(0,3))));
  return {charts,entities,allMonths};
}
const clickView=async(name)=>{await page.evaluate(n=>{const b=document.getElementById('view-button-'+n+'-wrapperEl');b&&b.dispatchEvent(new MouseEvent('click',{bubbles:true}));},name);};
await boot(page,state);
await new Promise(r=>setTimeout(r,12000));
await clickView('AnalyticsDataView');
await new Promise(r=>setTimeout(r,25000));
resps.length=0;
await clickView('GridDataView'); await new Promise(r=>setTimeout(r,8000));
await clickView('AnalyticsDataView'); await new Promise(r=>setTimeout(r,25000));
const base=analyze('BASELINE no filter');
fs.writeFileSync(OUT+'/filterverify_baseline.json',JSON.stringify(resps));
// now apply Nov filter via grid view
await clickView('GridDataView'); await new Promise(r=>setTimeout(r,8000));
const ready=await ensureFilterEdit(page); console.log('filteredit ready:',ready);
await page.evaluate(()=>{const c=Ext.getCmp('filteredit');const items=(c.items.items||c.items.getRange&&c.items.getRange()||[]);const fe=items.find(i=>/FilterEdit/.test(i.xtype||i.$className||''));if(fe&&fe.model&&typeof fe.model.clearFilters==='function')fe.model.clearFilters();});
await new Promise(r=>setTimeout(r,2500));
const added=await addRuleViaUI(page,'Месяц когорты'); console.log('rule added:',added);
await new Promise(r=>setTimeout(r,1500));
const setRes=await page.evaluate(()=>{
  const c=Ext.getCmp('filteredit');const items=(c.items.items||c.items.getRange&&c.items.getRange()||[]);
  const fe=items.find(i=>/FilterEdit/.test(i.xtype||i.$className||''));if(!fe)return{err:'no fe'};
  const fm=fe.filterManager;const nodes=[];
  const walk=(coll)=>{(coll||[]).forEach(k=>{if(/CompareFilter/.test(k.$className||''))nodes.push(k);if(k.collection&&k.collection.items)walk(k.collection.items);});};
  walk(fm.filters.collection.items);const node=nodes[nodes.length-1];if(!node)return{err:'no node'};
  node.comparisonType=3;fm.provider.setRightExpressionValue(node,new Date('2026-11-01T00:00:00'),null,8);
  return{ok:true};
});
console.log('rule set:',JSON.stringify(setRes));
await applyFilter(page); await new Promise(r=>setTimeout(r,9000));
resps.length=0;
await clickView('AnalyticsDataView'); await new Promise(r=>setTimeout(r,30000));
const nov=analyze('NOV FILTER = 01.11.2026');
fs.writeFileSync(OUT+'/filterverify_nov.json',JSON.stringify(resps));
await page.screenshot({path:OUT+'/fix9-closeout-10c-filter-verify-dashboard.png'});
await browser.close();
console.log('DONE');
