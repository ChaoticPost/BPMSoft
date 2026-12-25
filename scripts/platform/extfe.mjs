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
  const pos=await page.evaluate(()=>{const b=document.querySelector('[data-item-marker="filterButton"]');if(!b||!b.offsetWidth)return null;const r=b.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};});
  await page.mouse.click(pos.x,pos.y);await new Promise(r=>setTimeout(r,2500));
  const mi=await page.evaluate(()=>{const items=Array.from(document.querySelectorAll('.menu-wrap li')).filter(li=>li.offsetWidth&&li.offsetHeight);const it=items.find(e=>(e.innerText||'').includes('Добавить условие'));if(!it)return null;const r=it.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};});
  if(mi){await page.mouse.click(mi.x,mi.y);await new Promise(r=>setTimeout(r,6000));}
}
const out=await page.evaluate(()=>{
  const res={};
  const fe=Ext.getCmp('t-comp565');
  if(!fe)return 'NOFE';
  res.feKeys=Object.keys(fe).filter(k=>/rule|filter|cond|model|manager|apply|value|item/i.test(k));
  res.filtersType=typeof fe.filters;res.selectedFiltersType=typeof fe.selectedFilters;
  try{res.filtersJSON=JSON.stringify(fe.filters).slice(0,1500);}catch(e){res.filtersErr=''+e;}
  try{res.selJSON=JSON.stringify(fe.selectedFilters).slice(0,1500);}catch(e){res.selErr=''+e;}
  // filterManager
  const fm=fe.filterManager;
  res.fmType=fm?(fm.$className||typeof fm):null;
  if(fm){try{res.fmProto=Object.getOwnPropertyNames(Object.getPrototypeOf(fm)).filter(m=>/filter|rule|cond|apply|add|value|esq|query/i.test(m)).slice(0,60);}catch(e){}}
  // model proto full method list (all, not just filtered)
  const m=fe.model;
  if(m){try{res.modelAll=Object.getOwnPropertyNames(Object.getPrototypeOf(m)).slice(0,120);}catch(e){}}
  // fe's own proto methods
  try{res.feProto=Object.getOwnPropertyNames(Object.getPrototypeOf(fe)).filter(m=>/rule|filter|cond|value|apply|add|click|render/i.test(m)).slice(0,60);}catch(e){}
  return res;
});
console.log(JSON.stringify(out,null,1).slice(0,10000));
await browser.close();
