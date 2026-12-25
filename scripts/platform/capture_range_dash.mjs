import puppeteer from 'puppeteer';
import fs from 'fs';
import {boot,ensureFilterEdit,addRuleViaUI,applyFilter,BASE} from './filterkit.mjs';
const state=JSON.parse(fs.readFileSync('/tmp/bpmsoft-supervisor.state.json','utf8'));
const OUT='/Users/daria/Code/Projects/BPMSoft/docs/pr13-dashboards/evidence/fix9-closeout-2026-12-25';
const browser=await puppeteer.launch({headless:true,args:['--no-sandbox','--disable-blink-features=AutomationControlled','--window-size=1600,1000'],defaultViewport:{width:1600,height:1000}});
const page=await browser.newPage(); page.setDefaultTimeout(120000);
await boot(page,state);
const ready=await ensureFilterEdit(page);
console.log('ready:',ready);
// ensure exactly the range: inspect current nodes
const nodesInfo=await page.evaluate(()=>{
  const c=Ext.getCmp('filteredit');
  const items=(c.items.items||c.items.getRange&&c.items.getRange()||[]);
  const fe=items.find(i=>/FilterEdit/.test(i.xtype||i.$className||''));
  if(!fe)return {err:'nofe'};
  const fm=fe.filterManager;
  const nodes=[];
  const walk=(coll)=>{(coll||[]).forEach(k=>{if(/CompareFilter/.test(k.$className||''))nodes.push(k);if(k.collection&&k.collection.items)walk(k.collection.items);});};
  walk(fm.filters.collection.items);
  return {n:nodes.length,nodes:nodes.map(x=>({key:x.key,ct:x.comparisonType}))};
});
console.log('nodes:',JSON.stringify(nodesInfo));
// if only 1 node, add second via UI
let nodeCount=nodesInfo.n||0;
if(nodeCount<2){
  const added=await addRuleViaUI(page,'Месяц когорты');
  console.log('added second:',added);
  await new Promise(r=>setTimeout(r,2000));
}
// set nodes to range: sort by key for determinism; assign >=Oct to first, <=Nov to second
const setRes=await page.evaluate(()=>{
  const c=Ext.getCmp('filteredit');
  const items=(c.items.items||c.items.getRange&&c.items.getRange()||[]);
  const fe=items.find(i=>/FilterEdit/.test(i.xtype||i.$className||''));
  if(!fe)return {err:'nofe'};
  const fm=fe.filterManager;
  const nodes=[];
  const walk=(coll)=>{(coll||[]).forEach(k=>{if(/CompareFilter/.test(k.$className||''))nodes.push(k);if(k.collection&&k.collection.items)walk(k.collection.items);});};
  walk(fm.filters.collection.items);
  nodes.sort((a,b)=>(a.key||'').localeCompare(b.key||''));
  const res={count:nodes.length};
  if(nodes.length>=2){
    fm.provider.setRightExpressionValue(nodes[0],new Date('2026-10-01T00:00:00'),null,8);nodes[0].comparisonType=8;
    fm.provider.setRightExpressionValue(nodes[1],new Date('2026-11-01T00:00:00'),null,8);nodes[1].comparisonType=6;
    res.set='range2';
  }else if(nodes.length===1){
    fm.provider.setRightExpressionValue(nodes[0],new Date('2026-10-01T00:00:00'),null,8);nodes[0].comparisonType=8;
    res.set='ge-only';
  }
  return res;
});
console.log('set:',JSON.stringify(setRes));
await applyFilter(page);
await new Promise(r=>setTimeout(r,9000));
const grid=await page.evaluate(()=>{const t=document.body.innerText;return {hasOct:/01\.10\.2026|октябр/i.test(t),hasNov:/01\.11\.2026|ноябр/i.test(t),hasDec:/01\.12\.2026|декабр/i.test(t)};});
console.log('GRID:',JSON.stringify(grid));
// switch to AnalyticsDataView (persists activeViewName) then reload for fresh dashboard load
await page.evaluate(()=>{const b=document.getElementById('view-button-AnalyticsDataView-wrapperEl');b&&b.dispatchEvent(new MouseEvent('click',{bubbles:true}));});
await new Promise(r=>setTimeout(r,5000));
// now reload to force fresh chart queries with persisted filter
const chartResp=[];
page.on('response',async res=>{const u=res.url();if(u.includes('SyncReply/SelectQuery')){try{const t=await res.text();if(t.includes('ChuPromoCohortStat'))chartResp.push(t.slice(0,3000));}catch{}}});
await page.reload({waitUntil:'domcontentloaded'});
await page.waitForFunction(()=>document.body.innerText.length>200,{timeout:120000});
await new Promise(r=>setTimeout(r,18000));
await new Promise(r=>setTimeout(r,8000));
console.log('CHART RESPONSES:',chartResp.length);
const periods=[...new Set(chartResp.join(' ').match(/"ChuCohortPeriod":"[^"]+"/g)||[])];
const names=[...new Set(chartResp.join(' ').match(/"ChuName":"[^"]+"/g)||[])];
console.log('periods:',JSON.stringify(periods));
console.log('names:',JSON.stringify(names));
await page.screenshot({path:OUT+'/fix9-closeout-11b-filter-range-dashboard.png'});
fs.writeFileSync(OUT+'/filter_range_chart_resp.json',JSON.stringify(chartResp,null,1));
await browser.close();
