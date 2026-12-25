import puppeteer from 'puppeteer';
import fs from 'fs';
const state=JSON.parse(fs.readFileSync('/tmp/bpmsoft-supervisor.state.json','utf8'));
const BASE='https://study-mirea389.cloudbpm.ru';
const VALUE=process.argv[2]||'2026-11-01';
const CMP=parseInt(process.argv[3]||'3'); // 3=EQUAL,8=GREATER_OR_EQUAL,6=LESS_OR_EQUAL
const browser=await puppeteer.launch({headless:true,args:['--no-sandbox','--disable-blink-features=AutomationControlled','--window-size=1600,1000'],defaultViewport:{width:1600,height:1000}});
const page=await browser.newPage(); page.setDefaultTimeout(120000);
const chartQueries=[];
page.on('request',r=>{const pd=r.postData()||'';if(pd.includes('SelectQuery')&&pd.includes('Chu'))chartQueries.push(pd.slice(0,1500));});
await page.setCookie(...state.cookies);
await page.goto(BASE+'/Nui/ViewModule.aspx',{waitUntil:'domcontentloaded'});
await page.evaluate((e)=>{for(const {name,value} of e)localStorage.setItem(name,value)},state.origins[0].localStorage);
await page.reload({waitUntil:'domcontentloaded'});
await page.waitForFunction(()=>document.body.innerText.length>200,{timeout:120000});
await new Promise(r=>setTimeout(r,5000));
await page.evaluate(()=>{location.hash='#SectionModuleV2/ChuPromoCohortStat7386c037Section'});
await new Promise(r=>setTimeout(r,16000));
let st=await page.evaluate(()=>{const e=document.getElementById('filteredit');return {h:e?e.offsetHeight:0,cmp:!!(window.Ext&&Ext.getCmp&&Ext.getCmp('filteredit'))};});
if(st.h<100||!st.cmp){
  const pos=await page.evaluate(()=>{const fc=document.querySelector('.filters-container-wrapClass');if(!fc)return null;const btns=Array.from(fc.querySelectorAll('[class*=btn],span,div')).filter(e=>{const r=e.getBoundingClientRect();return r.width>10&&r.height>10;});const b=btns[btns.length-1]||fc;const r=b.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};});
  if(pos){await page.mouse.click(pos.x,pos.y);await new Promise(r=>setTimeout(r,4000));}
}
await page.waitForFunction(()=>window.Ext&&Ext.getCmp&&Ext.getCmp('filteredit'),{timeout:20000}).catch(()=>{});
const c=await page.evaluate(()=>{const el=document.querySelector('.filteredit-group-rules-add');if(!el)return null;el.scrollIntoView({block:'center'});const r=el.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};});
if(c){await page.mouse.click(c.x,c.y);await new Promise(r=>setTimeout(r,3000));}
const cb=await page.evaluate(()=>{const el=document.getElementById('itemComboBox-el');if(!el)return null;const r=el.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};});
if(cb){await page.mouse.click(cb.x,cb.y);await new Promise(r=>setTimeout(r,2000));await page.keyboard.type('Месяц когорты',{delay:40});await new Promise(r=>setTimeout(r,2500));}
const target=await page.evaluate(()=>{const items=Array.from(document.querySelectorAll('.listview li'));const it=items.find(e=>(e.innerText||'').trim()==='Месяц когорты'&&e.getBoundingClientRect().width>0);if(!it)return null;const r=it.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};});
if(target){await page.mouse.click(target.x,target.y);await new Promise(r=>setTimeout(r,1500));}
const sel=await page.evaluate(()=>{const el=document.querySelector('[data-item-marker="select-button"]');if(!el)return null;const r=el.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};});
if(sel){await page.mouse.click(sel.x,sel.y);await new Promise(r=>setTimeout(r,2500));}
await new Promise(r=>setTimeout(r,3000));
const setRes=await page.evaluate(({val,cmp})=>{
  const c=Ext.getCmp('filteredit');
  const items=(c.items.items||c.items.getRange&&c.items.getRange()||[]);
  const fe=items.find(i=>/FilterEdit/.test(i.xtype||i.$className||''));
  if(!fe)return {err:'no fe'};
  const fm=fe.filterManager;
  const node=fm.filters.collection.items[0];
  node.comparisonType=cmp;
  fm.provider.setRightExpressionValue(node,new Date(val+'T00:00:00'),null,8);
  return {ok:true,ser:fm.serializeFilters().slice(0,300)};
},{val:VALUE,cmp:CMP});
console.log('SET:',JSON.stringify(setRes).slice(0,400));
// apply
await page.evaluate(()=>{
  const c=Ext.getCmp('filteredit');
  const items=(c.items.items||c.items.getRange&&c.items.getRange()||[]);
  const fe=items.find(i=>/FilterEdit/.test(i.xtype||i.$className||''));
  if(fe&&fe.model&&typeof fe.model.applyButton==='function')fe.model.applyButton();
});
await new Promise(r=>setTimeout(r,9000));
// check grid filtered
const grid=await page.evaluate(()=>{
  const t=document.body.innerText;
  return {hasNov:/01\.11\.2026|ноябр/i.test(t),hasOct:/01\.10\.2026|октябр/i.test(t),hasDec:/01\.12\.2026|декабр/i.test(t)};
});
console.log('GRID AFTER APPLY:',JSON.stringify(grid));
// switch to AnalyticsDataView (dashboard)
await page.evaluate(()=>{const b=document.getElementById('view-button-AnalyticsDataView-wrapperEl');b&&b.dispatchEvent(new MouseEvent('click',{bubbles:true}));});
await new Promise(r=>setTimeout(r,14000));
// capture any chart queries fired
await new Promise(r=>setTimeout(r,6000));
const dash=await page.evaluate(()=>{
  const t=document.body.innerText;
  return {snippet:t.slice(0,200),hasNov:/ноябр|11\.2026|2026-11/i.test(t),hasOct:/октябр|10\.2026|2026-10/i.test(t),hasDec:/декабр|12\.2026|2026-12/i.test(t),widgetTexts:Array.from(document.querySelectorAll('[class*=widget],[class*=chart],[class*=dashboard]')).map(e=>(e.innerText||'').slice(0,80)).filter(Boolean).slice(0,15)};
});
console.log('DASH:',JSON.stringify(dash).slice(0,3000));
console.log('CHART QUERIES:',chartQueries.length);
chartQueries.slice(-4).forEach((q,i)=>console.log(' CQ'+i,q.slice(0,400)));
fs.writeFileSync('/tmp/filterdash_queries.json',JSON.stringify(chartQueries,null,1));
await page.screenshot({path:'/tmp/filterdash.png'});
await browser.close();
