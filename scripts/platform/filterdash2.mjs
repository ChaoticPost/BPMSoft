import puppeteer from 'puppeteer';
import fs from 'fs';
import {boot,ensureFilterEdit,addRuleViaUI,applyFilter,BASE} from './filterkit.mjs';
const state=JSON.parse(fs.readFileSync('/tmp/bpmsoft-supervisor.state.json','utf8'));
const VALUE=process.argv[2]||'2026-11-01';
const CMP=parseInt(process.argv[3]||'3');
const browser=await puppeteer.launch({headless:true,args:['--no-sandbox','--disable-blink-features=AutomationControlled','--window-size=1600,1000'],defaultViewport:{width:1600,height:1000}});
const page=await browser.newPage(); page.setDefaultTimeout(120000);
const chartQueries=[];
page.on('request',r=>{const pd=r.postData()||'';if(pd.includes('SelectQuery'))chartQueries.push(pd.slice(0,2000));});
await boot(page,state);
const ready=await ensureFilterEdit(page);
console.log('filteredit ready:',ready);
const added=await addRuleViaUI(page,'Месяц когорты');
console.log('rule added:',added);
await new Promise(r=>setTimeout(r,2000));
const setRes=await page.evaluate(({val,cmp})=>{
  const c=Ext.getCmp('filteredit');
  if(!c||!c.items)return {err:'no cmp'};
  const items=(c.items.items||c.items.getRange&&c.items.getRange()||[]);
  const fe=items.find(i=>/FilterEdit/.test(i.xtype||i.$className||''));
  if(!fe)return {err:'no fe'};
  const fm=fe.filterManager;
  const kids=fm.filters.collection.items;
  // find the CompareFilter node(s) for ChuCohortPeriod
  const nodes=[];
  kids.forEach(k=>{if(/CompareFilter/.test(k.$className||''))nodes.push(k);});
  if(!nodes.length&&kids[0]&&kids[0].collection)kids[0].collection.items.forEach(k=>{if(/CompareFilter/.test(k.$className||''))nodes.push(k);});
  const node=nodes[nodes.length-1];
  if(!node)return {err:'no node',kids:kids.map(k=>k.$className)};
  node.comparisonType=cmp;
  fm.provider.setRightExpressionValue(node,new Date(val+'T00:00:00'),null,8);
  return {ok:true,nodeKey:node.key,ser:fm.serializeFilters().slice(0,350)};
},{val:VALUE,cmp:CMP});
console.log('SET:',JSON.stringify(setRes).slice(0,500));
await applyFilter(page);
await new Promise(r=>setTimeout(r,9000));
const grid=await page.evaluate(()=>{const t=document.body.innerText;return {hasNov:/01\.11\.2026|ноябр/i.test(t),hasOct:/01\.10\.2026|октябр/i.test(t),hasDec:/01\.12\.2026|декабр/i.test(t)};});
console.log('GRID:',JSON.stringify(grid));
// switch to dashboard view
await page.evaluate(()=>{const b=document.getElementById('view-button-AnalyticsDataView-wrapperEl');b&&b.dispatchEvent(new MouseEvent('click',{bubbles:true}));});
await new Promise(r=>setTimeout(r,15000));
await new Promise(r=>setTimeout(r,6000));
const dash=await page.evaluate(()=>{
  const t=document.body.innerText;
  const widgets=Array.from(document.querySelectorAll('[class*=widget],[class*=chart],[class*=dashboard],[class*=kpi]')).map(e=>(e.innerText||'').replace(/\s+/g,' ').slice(0,120)).filter(Boolean).slice(0,20);
  return {hasNov:/ноябр|11\.2026|2026-11|Ноябрь/i.test(t),hasOct:/октябр|10\.2026|2026-10|Октябрь/i.test(t),hasDec:/декабр|12\.2026|2026-12|Декабрь/i.test(t),widgets};
});
console.log('DASH:',JSON.stringify(dash).slice(0,3500));
console.log('CHART QUERIES:',chartQueries.length);
// look for ChuCohortPeriod in chart queries
const withFilter=chartQueries.filter(q=>/ChuCohortPeriod|2026-11|cohortPeriod/i.test(q));
console.log('queries mentioning period:',withFilter.length);
withFilter.slice(-3).forEach((q,i)=>console.log(' FQ'+i,q.slice(0,600)));
fs.writeFileSync('/tmp/filterdash2_queries.json',JSON.stringify(chartQueries,null,1));
await page.screenshot({path:'/tmp/filterdash2.png'});
await browser.close();
