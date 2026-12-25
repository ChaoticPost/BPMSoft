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
  res.addFilterSrc=(''+fm.addFilter).slice(0,1500);
  res.setRightValSrc=(''+fm.setRightExpressionValue).slice(0,1200);
  res.serializeSrc=(''+fm.serializeFilters).slice(0,1200);
  // FilterGroup props
  const g=fm.filters;
  res.groupKeys=Object.keys(g);
  res.groupProto=Object.getOwnPropertyNames(Object.getPrototypeOf(g)).filter(m=>/filter|add|item|child|push|insert|remove/i.test(m)).slice(0,40);
  // try to find children collection
  res.groupItemsType=typeof g.items; res.groupItemsIsArr=Array.isArray(g.items);
  try{res.groupItemsLen=g.items?(g.items.length||g.items.getCount&&g.items.getCount()):'n/a';}catch(e){}
  res.groupFiltersType=typeof g.filters;
  return res;
});
console.log(JSON.stringify(out,null,1).slice(0,12000));
await browser.close();
