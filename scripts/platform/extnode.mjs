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
// add condition via UI: click add -> modal -> pick Месяц когорты -> Выбрать
const c=await page.evaluate(()=>{const el=document.querySelector('.filteredit-group-rules-add');if(!el)return null;el.scrollIntoView({block:'center'});const r=el.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};});
if(c){await page.mouse.click(c.x,c.y);await new Promise(r=>setTimeout(r,3000));}
const cb=await page.evaluate(()=>{const el=document.getElementById('itemComboBox-el');if(!el)return null;const r=el.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};});
if(cb){await page.mouse.click(cb.x,cb.y);await new Promise(r=>setTimeout(r,2000));await page.keyboard.type('Месяц когорты',{delay:40});await new Promise(r=>setTimeout(r,2500));}
const target=await page.evaluate(()=>{const items=Array.from(document.querySelectorAll('.listview li'));const it=items.find(e=>(e.innerText||'').trim()==='Месяц когорты'&&e.getBoundingClientRect().width>0);if(!it)return null;const r=it.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};});
if(target){await page.mouse.click(target.x,target.y);await new Promise(r=>setTimeout(r,1500));}
const sel=await page.evaluate(()=>{const el=document.querySelector('[data-item-marker="select-button"]');if(!el)return null;const r=el.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};});
if(sel){await page.mouse.click(sel.x,sel.y);await new Promise(r=>setTimeout(r,2500));}
await new Promise(r=>setTimeout(r,3000));
// now dump fm.filters tree deeply
const out=await page.evaluate(()=>{
  const res={};
  const c=Ext.getCmp('filteredit');
  const items=(c.items.items||c.items.getRange&&c.items.getRange()||[]);
  const fe=items.find(i=>/FilterEdit/.test(i.xtype||i.$className||''));
  if(!fe)return {err:'no fe'};
  const fm=fe.filterManager;
  const asArr=x=>{if(!x)return[];if(Array.isArray(x))return x;if(x.items&&Array.isArray(x.items))return x.items;if(typeof x.getRange==='function')return x.getRange();if(typeof x.each==='function'){const a=[];x.each(i=>a.push(i));return a;}if(typeof x.getCount==='function'){const a=[];for(let i=0;i<x.getCount();i++)a.push(x.getAt?x.getAt(i):x.items[i]);return a;}return[];};
  const dump=(n,d)=>{
    if(!n||d>6)return null;
    const o={$:n.$className||n.constructor.name};
    ['key','name','columnName','caption','comparisonType','filterType','logicalOperation','isEnabled','dataValueType','rightExpression','leftExpression','parentCollection'].forEach(k=>{
      try{const v=n[k];if(v===undefined)return;
        if(k==='rightExpression'||k==='leftExpression'){o[k]=v?{ctor:v.$className||v.constructor.name,keys:Object.keys(v).slice(0,15),expressionType:v.expressionType,value:v.value,displayValue:v.displayValue,macrosType:v.macrosType,functionType:v.functionType}:null;}
        else if(typeof v==='object'&&v!==null){o[k]='[obj]';}else o[k]=v;
      }catch(e){}
    });
    const kids=n.items!==undefined?n.items:(n.collection!==undefined?n.collection:n.filters);
    const arr=asArr(kids);
    if(arr.length)o.kids=arr.map(k=>dump(k,d+1));
    return o;
  };
  res.tree=dump(fm.filters,0);
  return res;
});
console.log(JSON.stringify(out,null,1).slice(0,14000));
await browser.close();
