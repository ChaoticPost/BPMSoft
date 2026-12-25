import puppeteer from 'puppeteer';
import fs from 'fs';
const state=JSON.parse(fs.readFileSync('/tmp/bpmsoft-supervisor.state.json','utf8'));
const BASE='https://study-mirea389.cloudbpm.ru';
const MODE=process.argv[2]||'date'; // date|iso|obj
const browser=await puppeteer.launch({headless:true,args:['--no-sandbox','--disable-blink-features=AutomationControlled','--window-size=1600,1000'],defaultViewport:{width:1600,height:1000}});
const page=await browser.newPage(); page.setDefaultTimeout(120000);
const selResults=[];
page.on('response',async res=>{const u=res.url();if(u.includes('SelectQuery')){try{const t=await res.text();selResults.push(t.slice(0,400));}catch{}}});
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
const setRes=await page.evaluate((mode)=>{
  const c=Ext.getCmp('filteredit');
  const items=(c.items.items||c.items.getRange&&c.items.getRange()||[]);
  const fe=items.find(i=>/FilterEdit/.test(i.xtype||i.$className||''));
  if(!fe)return {err:'no fe'};
  const fm=fe.filterManager;
  const node=fm.filters.collection.items[0];
  let val;
  if(mode==='date')val=new Date('2026-11-01T00:00:00');
  else if(mode==='iso')val='2026-11-01T00:00:00';
  else if(mode==='obj')val={value:'2026-11-01',displayValue:'01.11.2026'};
  else val='2026-11-01';
  try{fm.provider.setRightExpressionValue(node,val,null,8);return {ok:true,param:JSON.stringify(node.rightExpression.parameter).slice(0,300)};}catch(e){return {err:''+e};}
},MODE);
console.log('SET:',JSON.stringify(setRes).slice(0,500));
await page.evaluate(()=>{
  const c=Ext.getCmp('filteredit');
  const items=(c.items.items||c.items.getRange&&c.items.getRange()||[]);
  const fe=items.find(i=>/FilterEdit/.test(i.xtype||i.$className||''));
  if(fe&&fe.model&&typeof fe.model.applyButton==='function')fe.model.applyButton();
});
await new Promise(r=>setTimeout(r,9000));
console.log('SEL RESULTS:',JSON.stringify(selResults.slice(-3),null,1).slice(0,2000));
const grid=await page.evaluate(()=>{
  const t=document.body.innerText;
  const gridEl=document.querySelector('[class*=grid][class*=body], .grid-body, [class*=GridDataView]');
  return {gt:gridEl?gridEl.innerText.slice(0,600):'NO GRID',hasNov:/01\.11\.2026|ноябр/i.test(t),hasOct:/01\.10\.2026|октябр/i.test(t),hasDec:/01\.12\.2026|декабр/i.test(t)};
});
console.log('GRID:',JSON.stringify(grid).slice(0,1500));
await page.screenshot({path:'/tmp/filterapply3_'+MODE+'.png'});
await browser.close();
