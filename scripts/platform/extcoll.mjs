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
let st=await page.evaluate(()=>{const e=document.getElementById('filteredit');return {h:e?e.offsetHeight:0,cmp:!!(window.Ext&&Ext.getCmp&&Ext.getCmp('filteredit'))};});
if(st.h<100||!st.cmp){
  const pos=await page.evaluate(()=>{const fc=document.querySelector('.filters-container-wrapClass');if(!fc)return null;const btns=Array.from(fc.querySelectorAll('[class*=btn],span,div')).filter(e=>{const r=e.getBoundingClientRect();return r.width>10&&r.height>10;});const b=btns[btns.length-1]||fc;const r=b.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};});
  if(pos){await page.mouse.click(pos.x,pos.y);await new Promise(r=>setTimeout(r,3000));}
}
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
const out=await page.evaluate(()=>{
  const res={};
  const c=Ext.getCmp('filteredit');
  const items=(c.items.items||c.items.getRange&&c.items.getRange()||[]);
  const fe=items.find(i=>/FilterEdit/.test(i.xtype||i.$className||''));
  if(!fe)return {err:'no fe'};
  const fm=fe.filterManager;
  const g=fm.filters;
  // inspect collection structures
  const insp=(o,name)=>{if(!o)return{name,none:true};const r={name,ctor:o.$className||o.constructor.name,type:typeof o};try{r.keys=Object.keys(o).slice(0,25);}catch(e){}try{r.len=o.length!==undefined?o.length:(o.getCount?o.getCount():'?');}catch(e){}try{r.isArr=Array.isArray(o);}catch(e){}try{r.itemsType=o.items?(Array.isArray(o.items)?'array len'+o.items.length:(o.items.$className||typeof o.items)):'none';}catch(e){}return r;};
  res.g=insp(g,'g');
  res.gItems=insp(g.items,'g.items');
  res.gCollection=insp(g.collection,'g.collection');
  res.feFilters=insp(fe.filters,'fe.filters');
  res.feRendered=insp(fe.renderedFilters,'fe.renderedFilters');
  res.feSelected=insp(fe.selectedFilters,'fe.selectedFilters');
  res.feRenderedGroups=insp(fe.renderedGroups,'fe.renderedGroups');
  // try reading items content of g.items
  try{
    const gi=g.items;
    if(gi){
      if(Array.isArray(gi))res.gItemsArr=gi.map(x=>x.$className||x.constructor.name);
      else if(gi.items&&Array.isArray(gi.items))res.gItemsArr=gi.items.map(x=>x.$className||x.constructor.name);
      else if(typeof gi.each==='function'){const a=[];gi.each(x=>a.push(x.$className||x.constructor.name));res.gItemsArr=a;}
      else if(typeof gi.getRange==='function')res.gItemsArr=gi.getRange().map(x=>x.$className||x.constructor.name);
    }
  }catch(e){res.gReadErr=''+e;}
  return res;
});
console.log(JSON.stringify(out,null,1).slice(0,12000));
await browser.close();
