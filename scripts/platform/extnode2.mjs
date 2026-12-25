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
// ensure filter panel open: check element + component
let st=await page.evaluate(()=>{const e=document.getElementById('filteredit');return {h:e?e.offsetHeight:0,cmp:!!(window.Ext&&Ext.getCmp&&Ext.getCmp('filteredit'))};});
console.log('initial',JSON.stringify(st));
if(st.h<100||!st.cmp){
  // click the filters container button (funnel) - find any button in filters-container
  const pos=await page.evaluate(()=>{
    const fc=document.querySelector('.filters-container-wrapClass');
    if(!fc)return null;
    const btns=Array.from(fc.querySelectorAll('[class*=btn],span,div')).filter(e=>{const r=e.getBoundingClientRect();return r.width>10&&r.height>10;});
    const b=btns[btns.length-1]||fc;const r=b.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};
  });
  console.log('clicking filter container at',JSON.stringify(pos));
  if(pos){await page.mouse.click(pos.x,pos.y);await new Promise(r=>setTimeout(r,3000));}
  st=await page.evaluate(()=>{const e=document.getElementById('filteredit');return {h:e?e.offsetHeight:0,cmp:!!(window.Ext&&Ext.getCmp&&Ext.getCmp('filteredit'))};});
  console.log('after',JSON.stringify(st));
}
// add condition via UI
const c=await page.evaluate(()=>{const el=document.querySelector('.filteredit-group-rules-add');if(!el)return null;el.scrollIntoView({block:'center'});const r=el.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};});
if(!c){console.log('NO ADD BTN');await browser.close();process.exit(0);}
await page.mouse.click(c.x,c.y);
await new Promise(r=>setTimeout(r,3000));
const cb=await page.evaluate(()=>{const el=document.getElementById('itemComboBox-el');if(!el)return null;const r=el.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};});
if(cb){await page.mouse.click(cb.x,cb.y);await new Promise(r=>setTimeout(r,2000));await page.keyboard.type('Месяц когорты',{delay:40});await new Promise(r=>setTimeout(r,2500));}
const target=await page.evaluate(()=>{const items=Array.from(document.querySelectorAll('.listview li'));const it=items.find(e=>(e.innerText||'').trim()==='Месяц когорты'&&e.getBoundingClientRect().width>0);if(!it)return null;const r=it.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};});
if(target){await page.mouse.click(target.x,target.y);await new Promise(r=>setTimeout(r,1500));}
const sel=await page.evaluate(()=>{const el=document.querySelector('[data-item-marker="select-button"]');if(!el)return null;const r=el.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};});
if(sel){await page.mouse.click(sel.x,sel.y);await new Promise(r=>setTimeout(r,2500));}
await new Promise(r=>setTimeout(r,3000));
const out=await page.evaluate(()=>{
  const res={};
  const findFE=()=>{
    // scan all registered cmps
    const cands=[];
    try{
      if(Ext.ComponentManager&&Ext.ComponentManager.all){const all=Ext.ComponentManager.all;const keys=all.keys?all.keys():(all.getKeys?all.getKeys():[]);keys.forEach(k=>{const cmp=Ext.getCmp(k);if(cmp&&/FilterEdit/.test(cmp.xtype||cmp.$className||''))cands.push(cmp);});}
    }catch(e){res.scanErr=''+e;}
    if(!cands.length){const c=Ext.getCmp('filteredit');if(c&&c.items){const items=(c.items.items||c.items.getRange&&c.items.getRange()||[]);const fe=items.find(i=>/FilterEdit/.test(i.xtype||i.$className||''));if(fe)cands.push(fe);}}
    return cands[0]||null;
  };
  const fe=findFE();
  res.found=!!fe;res.feId=fe?fe.id:null;
  if(!fe)return res;
  const fm=fe.filterManager;
  const asArr=x=>{if(!x)return[];if(Array.isArray(x))return x;if(x.items&&Array.isArray(x.items))return x.items;if(typeof x.getRange==='function')return x.getRange();if(typeof x.each==='function'){const a=[];try{x.each(i=>a.push(i));}catch(e){}return a;}return[];};
  const dump=(n,d)=>{
    if(!n||d>6)return null;
    const o={$:n.$className||n.constructor.name};
    ['key','name','columnName','caption','comparisonType','filterType','logicalOperation','isEnabled','dataValueType'].forEach(k=>{try{const v=n[k];if(v!==undefined)o[k]=(typeof v==='object'&&v!==null)?'[obj]':v;}catch(e){}});
    ['leftExpression','rightExpression'].forEach(k=>{try{const v=n[k];o[k]=v?{ctor:v.$className||v.constructor.name,expressionType:v.expressionType,parameter:v.parameter?JSON.stringify(v.parameter).slice(0,120):undefined,macrosType:v.macrosType,functionType:v.functionType,keys:Object.keys(v).slice(0,12)}:null;}catch(e){o[k]='ERR';}});
    const kids=n.items!==undefined?n.items:(n.collection!==undefined?n.collection:undefined);
    const arr=asArr(kids);
    if(arr.length)o.kids=arr.map(k=>dump(k,d+1));
    return o;
  };
  res.tree=dump(fm?fm.filters:null,0);
  return res;
});
console.log(JSON.stringify(out,null,1).slice(0,16000));
await browser.close();
