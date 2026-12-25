import puppeteer from 'puppeteer';
import fs from 'fs';
import {boot,BASE,SECTION_HASH} from './filterkit.mjs';
const state=JSON.parse(fs.readFileSync('/tmp/bpmsoft-supervisor.state.json','utf8'));
const OUT='/Users/daria/Code/Projects/BPMSoft/docs/pr13-dashboards/evidence/fix9-closeout-2026-12-25';
const browser=await puppeteer.launch({headless:true,args:['--no-sandbox','--disable-blink-features=AutomationControlled','--window-size=1600,1200'],defaultViewport:{width:1600,height:1200}});
const page=await browser.newPage(); page.setDefaultTimeout(180000);
await boot(page,state);
await new Promise(r=>setTimeout(r,6000));
// 1) control dashboard fullPage
await page.evaluate(()=>{location.hash='#DashboardsModule';});
await page.waitForFunction(()=>document.body.innerText.includes('ProfIT.'),{timeout:120000});
await new Promise(r=>setTimeout(r,8000));
await page.evaluate(()=>{
  const els=Array.from(document.querySelectorAll('li.ts-box-sizing, [class*=tab], a, span, div'));
  const el=els.find(e=>(e.innerText||'').trim()==='ProfIT. Контроль данных'&&e.getBoundingClientRect().width>0);
  if(el)(el.querySelector('a,div,span')||el).dispatchEvent(new MouseEvent('click',{bubbles:true}));
});
await new Promise(r=>setTimeout(r,12000));
for(let i=0;i<12;i++){
  await page.evaluate(()=>{document.querySelectorAll('div').forEach(e=>{if(e.scrollHeight>e.clientHeight+80&&e.clientHeight>150)e.scrollTop=e.scrollHeight;});window.scrollTo(0,document.body.scrollHeight);});
  await new Promise(r=>setTimeout(r,1500));
}
await new Promise(r=>setTimeout(r,8000));
await page.screenshot({path:OUT+'/fix9-closeout-03b-weighted-control-full.png',fullPage:true});
console.log('ctrl fullpage saved');
// 2) cohort section: clear filter, verify all 6 rows
await page.evaluate(h=>{location.hash=h},SECTION_HASH);
await new Promise(r=>setTimeout(r,14000));
// ensure grid view
await page.evaluate(()=>{const b=document.getElementById('view-button-GridDataView-wrapperEl');b&&b.dispatchEvent(new MouseEvent('click',{bubbles:true}));});
await new Promise(r=>setTimeout(r,8000));
// clear filters via filteredit model
const clr=await page.evaluate(()=>{
  try{
    const c=Ext.getCmp('filteredit');
    if(!c)return 'nocmp';
    const items=(c.items.items||c.items.getRange&&c.items.getRange()||[]);
    const fe=items.find(i=>/FilterEdit/.test(i.xtype||i.$className||''));
    if(!fe)return 'nofe';
    if(fe.model&&typeof fe.model.clearFilters==='function'){fe.model.clearFilters();return 'cleared';}
    if(fe.filterManager&&typeof fe.filterManager.clearAll==='function'){fe.filterManager.clearAll();return 'cleared2';}
    return 'nomethod';
  }catch(e){return 'err:'+e.message;}
});
console.log('clear:',clr);
await new Promise(r=>setTimeout(r,3000));
// if clearFilters only clears model, also remove rules via apply of empty? try applyButton anyway
await page.evaluate(()=>{
  try{const c=Ext.getCmp('filteredit');const items=(c.items.items||[]);const fe=items.find(i=>/FilterEdit/.test(i.xtype||i.$className||''));if(fe&&fe.model&&fe.model.applyButton)fe.model.applyButton();}catch(e){}
});
await new Promise(r=>setTimeout(r,10000));
const grid=await page.evaluate(()=>{const t=document.body.innerText;return {oct:/01\.10\.2026|октябр/i.test(t),nov:/01\.11\.2026|ноябр/i.test(t),dec:/01\.12\.2026|декабр/i.test(t)};});
console.log('GRID after clear:',JSON.stringify(grid));
await page.screenshot({path:OUT+'/fix9-closeout-11c-filter-cleared.png'});
// 3) also dashboard view unfiltered for panels-cohorts evidence
await page.evaluate(()=>{const b=document.getElementById('view-button-AnalyticsDataView-wrapperEl');b&&b.dispatchEvent(new MouseEvent('click',{bubbles:true}));});
await new Promise(r=>setTimeout(r,15000));
for(let i=0;i<10;i++){
  await page.evaluate(()=>{document.querySelectorAll('div').forEach(e=>{if(e.scrollHeight>e.clientHeight+80&&e.clientHeight>150)e.scrollTop=e.scrollHeight;});window.scrollTo(0,document.body.scrollHeight);});
  await new Promise(r=>setTimeout(r,1200));
}
await new Promise(r=>setTimeout(r,8000));
await page.screenshot({path:OUT+'/fix9-closeout-13-panels-cohorts.png',fullPage:true});
console.log('cohort dash fullpage saved');
await browser.close();
