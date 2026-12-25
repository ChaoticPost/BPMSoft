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
  // enums
  ['FilterComparisonType','ComparisonType','FilterType','DataValueType','FilterLogicalOperation','LogicalOperation'].forEach(n=>{
    try{const e=window.BPMSoft[n];if(e)res[n]=e;}catch(_){res[n]='err';}
  });
  try{res.bpmFilters=Object.keys(BPMSoft.data.filters).slice(0,80);}catch(e){}
  // node dump
  const c=Ext.getCmp('filteredit');
  const items=(c.items.items||c.items.getRange&&c.items.getRange()||[]);
  const fe=items.find(i=>/FilterEdit/.test(i.xtype||i.$className||''));
  if(fe){
    const g=fe.filterManager.filters;
    const coll=g.collection.items;
    res.rootKids=coll.length;
    const grp=coll[0];
    res.grpCtor=grp.$className||grp.constructor.name;
    const gk=grp.collection?grp.collection.items:(grp.items&&grp.items.items?grp.items.items:[]);
    res.grpKids=gk.length;
    const node=gk[0]||grp;
    if(node){
      res.nodeCtor=node.$className||node.constructor.name;
      res.nodeKeys=Object.keys(node);
      res.nodeDump={};
      Object.keys(node).forEach(k=>{try{const v=node[k];if(typeof v!=='object'||v===null)res.nodeDump[k]=v;else if(v&&v.$className)res.nodeDump[k]='EXPR:'+v.$className;else res.nodeDump[k]='[obj]';}catch(e){}});
      const ser=(k)=>{try{return JSON.stringify(node[k],(kk,v)=>kk==='events'||kk==='observable'?undefined:v).slice(0,1500);}catch(e){return 'ERR '+e;}};
      res.leJSON=ser('leftExpression');res.reJSON=ser('rightExpression');
    }
  }
  return res;
});
console.log(JSON.stringify(out,null,1).slice(0,16000));
await browser.close();
