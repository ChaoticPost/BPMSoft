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
  const fm=fe.filterManager;
  // dump filterManager.filters structure (safe stringify)
  const safe=(o,d)=>{if(d>4)return '...';if(o===null||o===undefined)return o;if(typeof o!=='object')return o;if(o.constructor&&/Date/.test(o.constructor.name))return o.toISOString();const r={};for(const k in o){if(k==='events'||k==='observable'||k==='dom'||k==='el')continue;try{r[k]=safe(o[k],d+1);}catch(e){r[k]='ERR';}}return r;};
  res.fmFilters=safe(fm.filters,0);
  res.fmRootMeta=safe(fm.rootFiltersMetaData||fm._rootFiltersMetaData,0);
  res.fmKeys=Object.keys(fm);
  // model methods full
  const m=fe.model;
  res.modelMethods=Object.getOwnPropertyNames(Object.getPrototypeOf(m)).filter(x=>/apply|filter|rule|save|load|esq|query|condition|value/i.test(x));
  // filter classes
  res.filterClasses=fm.filterClasses?Object.keys(fm.filterClasses).slice(0,40):null;
  // getFiltersArray on model
  try{res.filtersArray=m.getFiltersArray?m.getFiltersArray().length:'n/a';}catch(e){res.faErr=''+e;}
  try{res.filterSample=JSON.stringify(m.getFiltersArray?m.getFiltersArray().slice(0,3):null).slice(0,2000);}catch(e){res.fsErr=''+e;}
  return res;
});
console.log(JSON.stringify(out,null,1).slice(0,12000));
await browser.close();
