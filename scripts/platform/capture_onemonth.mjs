import puppeteer from 'puppeteer';
import fs from 'fs';
import {boot,ensureFilterEdit,addRuleViaUI,applyFilter,BASE} from './filterkit.mjs';
const state=JSON.parse(fs.readFileSync('/tmp/bpmsoft-supervisor.state.json','utf8'));
const OUT='/Users/daria/Code/Projects/BPMSoft/docs/pr13-dashboards/evidence/fix9-closeout-2026-12-25';
const browser=await puppeteer.launch({headless:true,args:['--no-sandbox','--disable-blink-features=AutomationControlled','--window-size=1600,1000'],defaultViewport:{width:1600,height:1000}});
const page=await browser.newPage(); page.setDefaultTimeout(120000);
const chartResp=[];
page.on('response',async res=>{const u=res.url();if(u.includes('SyncReply/SelectQuery')){try{const t=await res.text();if(t.includes('ChuPromoCohortStat'))chartResp.push(t.slice(0,2500));}catch{}}});
await boot(page,state);
const ready=await ensureFilterEdit(page);
console.log('ready:',ready);
// clear existing filters via model.clearFilters or remove nodes
const clr=await page.evaluate(()=>{
  const c=Ext.getCmp('filteredit');
  const items=(c.items.items||c.items.getRange&&c.items.getRange()||[]);
  const fe=items.find(i=>/FilterEdit/.test(i.xtype||i.$className||''));
  if(!fe)return 'nofe';
  try{if(fe.model&&typeof fe.model.clearFilters==='function'){fe.model.clearFilters();return 'model.clearFilters';}}catch(e){return 'err '+e;}
  return 'no method';
});
console.log('clear:',clr);
await new Promise(r=>setTimeout(r,3000));
// verify rules gone
const rulesAfter=await page.evaluate(()=>document.querySelectorAll('.filteredit-rule').length);
console.log('rules after clear:',rulesAfter);
// add single Nov rule
const added=await addRuleViaUI(page,'Месяц когорты');
console.log('added:',added);
await new Promise(r=>setTimeout(r,1500));
const setRes=await page.evaluate(()=>{
  const c=Ext.getCmp('filteredit');
  const items=(c.items.items||c.items.getRange&&c.items.getRange()||[]);
  const fe=items.find(i=>/FilterEdit/.test(i.xtype||i.$className||''));
  if(!fe)return {err:'no fe'};
  const fm=fe.filterManager;
  const nodes=[];
  const walk=(coll)=>{(coll||[]).forEach(k=>{if(/CompareFilter/.test(k.$className||''))nodes.push(k);if(k.collection&&k.collection.items)walk(k.collection.items);});};
  walk(fm.filters.collection.items);
  const node=nodes[nodes.length-1];
  if(!node)return {err:'no node',n:nodes.length};
  node.comparisonType=3;
  fm.provider.setRightExpressionValue(node,new Date('2026-11-01T00:00:00'),null,8);
  return {ok:true,n:nodes.length,ser:fm.serializeFilters().slice(0,300)};
});
console.log('set:',JSON.stringify(setRes).slice(0,500));
await applyFilter(page);
await new Promise(r=>setTimeout(r,9000));
const grid=await page.evaluate(()=>{const t=document.body.innerText;return {hasNov:/01\.11\.2026|ноябр/i.test(t),hasOct:/01\.10\.2026|октябр/i.test(t),hasDec:/01\.12\.2026|декабр/i.test(t)};});
console.log('GRID NOV:',JSON.stringify(grid));
await page.evaluate(()=>{const b=document.getElementById('view-button-GridDataView-wrapperEl');b&&b.dispatchEvent(new MouseEvent('click',{bubbles:true}));});
await new Promise(r=>setTimeout(r,8000));
await page.screenshot({path:OUT+'/fix9-closeout-10-filter-one-month.png'});
console.log('saved 10-filter-one-month (grid)');
chartResp.length=0;
await page.evaluate(()=>{const b=document.getElementById('view-button-AnalyticsDataView-wrapperEl');b&&b.dispatchEvent(new MouseEvent('click',{bubbles:true}));});
await new Promise(r=>setTimeout(r,16000));
await new Promise(r=>setTimeout(r,6000));
const periods=[...new Set(chartResp.join(' ').match(/"ChuCohortPeriod":"[^"]+"/g)||[])];
const names=[...new Set(chartResp.join(' ').match(/"ChuName":"[^"]+"/g)||[])];
console.log('NOV CHART periods:',JSON.stringify(periods),'names:',JSON.stringify(names));
await page.screenshot({path:OUT+'/fix9-closeout-10b-filter-one-month-dashboard.png'});
console.log('saved 10b dashboard');
fs.writeFileSync(OUT+'/filter_onemonth_chart_resp.json',JSON.stringify(chartResp,null,1));
await browser.close();
