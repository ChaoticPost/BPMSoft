import puppeteer from 'puppeteer';
import fs from 'fs';
const state=JSON.parse(fs.readFileSync('/tmp/bpmsoft-supervisor.state.json','utf8'));
const BASE='https://study-mirea389.cloudbpm.ru';
const browser=await puppeteer.launch({headless:true,args:['--no-sandbox','--disable-blink-features=AutomationControlled','--window-size=1600,1000'],defaultViewport:{width:1600,height:1000}});
const page=await browser.newPage(); page.setDefaultTimeout(120000);
await page.setCookie(...state.cookies);
await page.goto(BASE+'/Nui/ViewModule.aspx',{waitUntil:'domcontentloaded'});
await page.evaluate((e)=>{for(const {name,value} of e)localStorage.setItem(name,value)},state.origins[0].localStorage);
await page.reload({waitUntil:'domcontentloaded'});
await page.waitForFunction(()=>document.body.innerText.length>200,{timeout:120000});
await new Promise(r=>setTimeout(r,5000));
await page.evaluate(()=>{location.hash='#SectionModuleV2/ChuPromoCohortStat7386c037Section'});
await new Promise(r=>setTimeout(r,16000));
// ensure panel open
let st=await page.evaluate(()=>{const e=document.getElementById('filteredit');return {h:e?e.offsetHeight:0,cmp:!!(window.Ext&&Ext.getCmp&&Ext.getCmp('filteredit'))};});
if(st.h<100||!st.cmp){
  const pos=await page.evaluate(()=>{const fc=document.querySelector('.filters-container-wrapClass');if(!fc)return null;const btns=Array.from(fc.querySelectorAll('[class*=btn],span,div')).filter(e=>{const r=e.getBoundingClientRect();return r.width>10&&r.height>10;});const b=btns[btns.length-1]||fc;const r=b.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};});
  if(pos){await page.mouse.click(pos.x,pos.y);await new Promise(r=>setTimeout(r,4000));}
}
// poll for component
await page.waitForFunction(()=>window.Ext&&Ext.getCmp&&Ext.getCmp('filteredit'),{timeout:20000}).catch(()=>{});
// add rule via UI
const c=await page.evaluate(()=>{const el=document.querySelector('.filteredit-group-rules-add');if(!el)return null;el.scrollIntoView({block:'center'});const r=el.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};});
if(c){await page.mouse.click(c.x,c.y);await new Promise(r=>setTimeout(r,3000));}
const cb=await page.evaluate(()=>{const el=document.getElementById('itemComboBox-el');if(!el)return null;const r=el.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};});
if(cb){await page.mouse.click(cb.x,cb.y);await new Promise(r=>setTimeout(r,2000));await page.keyboard.type('Месяц когорты',{delay:40});await new Promise(r=>setTimeout(r,2500));}
const target=await page.evaluate(()=>{const items=Array.from(document.querySelectorAll('.listview li'));const it=items.find(e=>(e.innerText||'').trim()==='Месяц когорты'&&e.getBoundingClientRect().width>0);if(!it)return null;const r=it.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};});
if(target){await page.mouse.click(target.x,target.y);await new Promise(r=>setTimeout(r,1500));}
const sel=await page.evaluate(()=>{const el=document.querySelector('[data-item-marker="select-button"]');if(!el)return null;const r=el.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};});
if(sel){await page.mouse.click(sel.x,sel.y);await new Promise(r=>setTimeout(r,2500));}
await new Promise(r=>setTimeout(r,3000));
const res=await page.evaluate(()=>{
  const out={};
  const c=Ext.getCmp('filteredit');
  if(!c)return {err:'no cmp'};
  const items=(c.items.items||c.items.getRange&&c.items.getRange()||[]);
  const fe=items.find(i=>/FilterEdit/.test(i.xtype||i.$className||''));
  if(!fe)return {err:'no fe',items:items.map(i=>i.id)};
  const fm=fe.filterManager;
  const node=fm.filters.collection.items[0];
  out.nodeBefore={ctor:node.$className,key:node.key,ct:node.comparisonType,dvt:node.dataValueType};
  const p=fm.provider;
  const tries=[
    ()=>p.setRightExpressionValue(node,'2026-11-01',null,8),
  ];
  try{tries[0]();out.setOk=true;}catch(e){out.setErr=''+e;}
  const re=node.rightExpression;
  out.reCtor=re?re.$className||re.constructor.name:null;
  out.reExprType=re?re.expressionType:null;
  try{out.reParam=re&&re.parameter?JSON.stringify(re.parameter):null;}catch(e){out.reParamErr=''+e;}
  try{out.reVal=re?re.value:null;}catch(e){}
  try{out.nodeReAfter=node.rightExpression?JSON.stringify(Object.keys(node.rightExpression)):null;}catch(e){}
  try{out.serialized=fm.serializeFilters?JSON.stringify(fm.serializeFilters()).slice(0,1500):'nos';}catch(e){out.serErr=''+e;}
  return out;
});
console.log(JSON.stringify(res,null,1).slice(0,8000));
await browser.close();
