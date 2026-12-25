import puppeteer from 'puppeteer';
import fs from 'fs';
import {boot,ensureFilterEdit,addRuleViaUI,applyFilter,BASE} from './filterkit.mjs';
const state=JSON.parse(fs.readFileSync('/tmp/bpmsoft-supervisor.state.json','utf8'));
const browser=await puppeteer.launch({headless:true,args:['--no-sandbox','--disable-blink-features=AutomationControlled','--window-size=1600,1000'],defaultViewport:{width:1600,height:1000}});
const page=await browser.newPage(); page.setDefaultTimeout(120000);
const chartResp=[];
page.on('response',async res=>{const u=res.url();if(u.includes('SyncReply/SelectQuery')){try{const t=await res.text();if(t.includes('ChuPromoCohortStat')&&t.includes('ChuCohortPeriod'))chartResp.push(t.slice(0,2000));}catch{}}});
await boot(page,state);
const ready=await ensureFilterEdit(page);
console.log('ready:',ready);
// rule1: >= 2026-10-01
const a1=await addRuleViaUI(page,'Месяц когорты');
console.log('rule1:',a1);
await new Promise(r=>setTimeout(r,1500));
// rule2: <= 2026-11-01
const a2=await addRuleViaUI(page,'Месяц когорты');
console.log('rule2:',a2);
await new Promise(r=>setTimeout(r,1500));
// set both: first node >=Oct, second <=Nov
const setRes=await page.evaluate(()=>{
  const c=Ext.getCmp('filteredit');
  const items=(c.items.items||c.items.getRange&&c.items.getRange()||[]);
  const fe=items.find(i=>/FilterEdit/.test(i.xtype||i.$className||''));
  if(!fe)return {err:'no fe'};
  const fm=fe.filterManager;
  // collect all CompareFilter nodes in root group (and subgroups)
  const nodes=[];
  const walk=(coll)=>{(coll||[]).forEach(k=>{if(/CompareFilter/.test(k.$className||''))nodes.push(k);if(k.collection&&k.collection.items)walk(k.collection.items);});};
  walk(fm.filters.collection.items);
  nodes.sort((a,b)=>(a.key||'').localeCompare(b.key||''));
  const out={count:nodes.length};
  if(nodes.length>=2){
    fm.provider.setRightExpressionValue(nodes[0],new Date('2026-10-01T00:00:00'),null,8);
    nodes[0].comparisonType=8; // GREATER_OR_EQUAL
    fm.provider.setRightExpressionValue(nodes[1],new Date('2026-11-01T00:00:00'),null,8);
    nodes[1].comparisonType=6; // LESS_OR_EQUAL
    out.set='two';
  }else if(nodes.length===1){
    fm.provider.setRightExpressionValue(nodes[0],new Date('2026-10-01T00:00:00'),null,8);
    nodes[0].comparisonType=8;
    out.set='one-ge';
  }
  out.ser=fm.serializeFilters().slice(0,900);
  return out;
});
console.log('SET:',JSON.stringify(setRes).slice(0,1200));
await applyFilter(page);
await new Promise(r=>setTimeout(r,9000));
const grid=await page.evaluate(()=>{const t=document.body.innerText;return {hasOct:/01\.10\.2026|октябр/i.test(t),hasNov:/01\.11\.2026|ноябр/i.test(t),hasDec:/01\.12\.2026|декабр/i.test(t)};});
console.log('GRID RANGE:',JSON.stringify(grid));
chartResp.length=0;
await page.evaluate(()=>{const b=document.getElementById('view-button-AnalyticsDataView-wrapperEl');b&&b.dispatchEvent(new MouseEvent('click',{bubbles:true}));});
await new Promise(r=>setTimeout(r,16000));
await new Promise(r=>setTimeout(r,6000));
console.log('CHART RESPONSES:',chartResp.length);
chartResp.slice(0,3).forEach((r,i)=>{
  const rows=(r.match(/"ChuName":"[^"]+"/g)||[]);
  const periods=(r.match(/"ChuCohortPeriod":"[^"]+"/g)||[]);
  console.log('CR'+i,'names:',JSON.stringify(rows),'periods:',JSON.stringify([...new Set(periods)]));
});
fs.writeFileSync('/tmp/filterrange_resp.json',JSON.stringify(chartResp,null,1));
await page.screenshot({path:'/tmp/filterrange.png'});
await browser.close();
