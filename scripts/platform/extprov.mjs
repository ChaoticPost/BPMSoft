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
await new Promise(r=>setTimeout(r,14000));
await page.evaluate(()=>{const b=document.getElementById('view-button-GridDataView-wrapperEl');b&&b.dispatchEvent(new MouseEvent('click',{bubbles:true}));});
await new Promise(r=>setTimeout(r,6000));
let ph=await page.evaluate(()=>{const e=document.getElementById('filteredit');return e?e.offsetHeight:0;});
if(ph<100){
  const pos=await page.evaluate(()=>{const b=document.querySelector('[data-item-marker="filterButton"],[class*=filters-container] [class*=btn]');if(!b||!b.offsetWidth)return null;const r=b.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};});
  if(pos){await page.mouse.click(pos.x,pos.y);await new Promise(r=>setTimeout(r,2500));}
}
const out=await page.evaluate(()=>{
  const res={};
  const c=Ext.getCmp('filteredit');
  const items=(c.items.items||c.items.getRange&&c.items.getRange()||[]);
  const fe=items.find(i=>/FilterEdit/.test(i.xtype||i.$className||''));
  if(!fe)return {err:'no fe'};
  const fm=fe.filterManager;
  const p=fm.provider;
  res.providerType=p?(p.$className||typeof p):null;
  if(p){
    res.providerProto=Object.getOwnPropertyNames(Object.getPrototypeOf(p)).filter(m=>/filter|column|expression|value|schema|create|comparison/i.test(m)).slice(0,80);
    res.providerKeys=Object.keys(p).filter(k=>/schema|column|filter|meta|root/i.test(k)).slice(0,40);
    res.rootSchemaName=p.rootSchemaName;
    // createDefaultFilter source
    try{res.createDefSrc=(''+p.createDefaultFilter).slice(0,800);}catch(e){}
    try{res.setRightSrc=(''+p.setRightExpressionValue).slice(0,800);}catch(e){}
  }
  // FilterGroup children collection
  const g=fm.filters;
  res.gItemsCtor=g.items?(g.items.$className||g.items.constructor.name):null;
  res.gItemsKeys=g.items?Object.keys(g.items).slice(0,30):null;
  // Filter classes available
  res.filterMgrKeys=Object.keys(fm).slice(0,50);
  return res;
});
console.log(JSON.stringify(out,null,1).slice(0,12000));
await browser.close();
