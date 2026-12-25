import puppeteer from 'puppeteer';
import fs from 'fs';
const state=JSON.parse(fs.readFileSync('/tmp/bpmsoft-supervisor.state.json','utf8'));
const BASE='https://study-mirea389.cloudbpm.ru';
const VALUE=process.argv[2]||'2026-11-01';
const browser=await puppeteer.launch({headless:true,args:['--no-sandbox','--disable-blink-features=AutomationControlled','--window-size=1600,1000'],defaultViewport:{width:1600,height:1000}});
const page=await browser.newPage(); page.setDefaultTimeout(120000);
const queries=[];
page.on('request',r=>{const pd=r.postData()||'';if(pd.includes('SelectQuery')||pd.includes('EntityDataService')||pd.includes('SyncReply'))queries.push({u:r.url().slice(-60),pd:pd.slice(0,500)});});
page.on('response',async res=>{const u=res.url();if(u.includes('SyncReply')||u.includes('EntityDataService')){try{const t=await res.text();queries.push({resp:u.slice(-60),body:t.slice(0,800)});}catch{}}});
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
const setRes=await page.evaluate((val)=>{
  const c=Ext.getCmp('filteredit');
  const items=(c.items.items||c.items.getRange&&c.items.getRange()||[]);
  const fe=items.find(i=>/FilterEdit/.test(i.xtype||i.$className||''));
  if(!fe)return {err:'no fe'};
  const fm=fe.filterManager;
  const node=fm.filters.collection.items[0];
  fm.provider.setRightExpressionValue(node,val,null,8);
  return {ok:true};
},VALUE);
console.log('SET ok');
// try apply via model.applyButton() first, fallback button.onClick/handler
const applyRes=await page.evaluate(()=>{
  const res={};
  const c=Ext.getCmp('filteredit');
  const items=(c.items.items||c.items.getRange&&c.items.getRange()||[]);
  const fe=items.find(i=>/FilterEdit/.test(i.xtype||i.$className||''));
  if(!fe)return {err:'no fe'};
  try{
    if(typeof fe.model.applyButton==='function'){fe.model.applyButton();res.m='model.applyButton';}
  }catch(e){res.mErr=''+e;}
  return res;
});
console.log('APPLY model:',JSON.stringify(applyRes));
await new Promise(r=>setTimeout(r,9000));
// grid state: count visible data rows via various selectors + check for Nov-only
const grid=await page.evaluate(()=>{
  const t=document.body.innerText;
  const rows=document.querySelectorAll('.grid-row, tr, [class*=esn-grid-row], [class*=grid-data-row], [class*=row-wrapper]').length;
  // find grid body text
  const gridEl=document.querySelector('[class*=grid][class*=body], .grid-body, [class*=GridDataView]');
  const gt=gridEl?gridEl.innerText.slice(0,800):'NO GRID EL';
  return {rows,gt,hasNov:/01\.11\.2026|ноябр/i.test(t),hasOct:/01\.10\.2026|октябр/i.test(t),hasDec:/01\.12\.2026|декабр/i.test(t)};
});
console.log('GRID:',JSON.stringify(grid).slice(0,3000));
console.log('QUERIES:',queries.length);
queries.slice(-6).forEach(q=>console.log(' Q',q.u||q.resp,(q.pd||q.body||'').slice(0,300)));
fs.writeFileSync('/tmp/filterapply2_queries.json',JSON.stringify(queries,null,1));
await page.screenshot({path:'/tmp/filterapply2.png'});
await browser.close();
