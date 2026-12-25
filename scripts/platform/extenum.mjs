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
const out=await page.evaluate(()=>{
  const res={};
  // enums
  ['FilterComparisonType','ComparisonType','FilterType','DataValueType','LogicalFilterType','FilterLogicalOperation'].forEach(n=>{
    try{const e=window.BPMSoft[n]||window[n];if(e)res[n]=e;}catch(_){res[n]='err';}
  });
  // also check BPMSoft.data.filters
  try{res.filtersNS=Object.keys(BPMSoft.data.filters).slice(0,60);}catch(e){res.filtersNSErr=''+e;}
  // get a CompareFilter node's full dump
  const c=Ext.getCmp('filteredit');
  const items=(c.items.items||c.items.getRange&&c.items.getRange()||[]);
  const fe=items.find(i=>/FilterEdit/.test(i.xtype||i.$className||''));
  if(fe){
    const g=fe.filterManager.filters;
    const coll=g.collection.items;
    res.rootKids=coll.length;
    const node=coll[0].collection?coll[0].collection.items[0]:coll[0];
    if(node){
      res.nodeCtor=node.$className||node.constructor.name;
      res.nodeAllKeys=Object.keys(node);
      res.nodeDump={};
      Object.keys(node).forEach(k=>{try{const v=node[k];if(typeof v!=='object'||v===null)res.nodeDump[k]=v;else if(v&&v.$className)res.nodeDump[k]='[expr '+v.$className+']';else res.nodeDump[k]='[obj]';}catch(e){}});
      // expressions detail
      try{res.leFull=JSON.stringify(node.leftExpression,(k,v)=>k==='events'||k==='observable'?undefined:v).slice(0,1200);}catch(e){res.leErr=''+e;}
      try{res.reFull=JSON.stringify(node.rightExpression,(k,v)=>k==='events'||k==='observable'?undefined:v).slice(0,1200);}catch(e){res.reErr=''+e;}
    }
  }
  return res;
});
console.log(JSON.stringify(out,null,1).slice(0,14000));
await browser.close();
