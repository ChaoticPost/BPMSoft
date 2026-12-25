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
  const c=Ext.getCmp('filteredit');
  if(!c)return 'NOCMP';
  res.cmpKeys=Object.keys(c);
  res.itemEventHandlers=c.itemEventHandlers?JSON.stringify(c.itemEventHandlers).slice(0,2000):null;
  res.modelType=c.model?(c.model.$className||typeof c.model):null;
  if(c.model){
    res.modelKeys=Object.keys(c.model).filter(k=>typeof c.model[k]==='function'||/rule|filter|cond|value|apply|save|load/i.test(k)).slice(0,50);
    // prototype methods
    try{res.modelProto=Object.getOwnPropertyNames(Object.getPrototypeOf(c.model)).filter(m=>/rule|filter|cond|value|apply|save|load|add|set/i.test(m)).slice(0,50);}catch(e){res.protoErr=''+e;}
  }
  // items tree
  const asArr=x=>{if(!x)return[];if(Array.isArray(x))return x;if(x.items&&Array.isArray(x.items))return x.items;if(typeof x.getRange==='function')return x.getRange();if(typeof x.each==='function'){const a=[];x.each(i=>a.push(i));return a;}return[];};
  const dumpItems=(items,depth)=>{const a=[];asArr(items).forEach(it=>{try{a.push({d:depth,id:it.id,xt:it.xtype||it.$className,mk:Object.keys(it).filter(k=>/rule|filter|cond|model|value/i.test(k)).slice(0,10)});if(it.items)a.push(...dumpItems(it.items,depth+1));}catch(e){}});return a;};
  res.items=dumpItems(c.items,0).slice(0,40);
  return res;
});
console.log(JSON.stringify(out,null,1).slice(0,9000));
await browser.close();
