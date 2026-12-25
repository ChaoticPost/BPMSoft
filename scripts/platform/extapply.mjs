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
  if(pos){await page.mouse.click(pos.x,pos.y);await new Promise(r=>setTimeout(r,4000));}
}
await page.waitForFunction(()=>window.Ext&&Ext.getCmp&&Ext.getCmp('filteredit'),{timeout:20000}).catch(()=>{});
const out=await page.evaluate(()=>{
  const res={};
  const c=Ext.getCmp('filteredit');
  if(!c)return {err:'no cmp'};
  const items=(c.items.items||c.items.getRange&&c.items.getRange()||[]);
  const fe=items.find(i=>/FilterEdit/.test(i.xtype||i.$className||''));
  if(!fe)return {err:'no fe'};
  const m=fe.model;
  res.modelCtor=m.$className||m.constructor.name;
  // full proto methods
  let proto=m,methods=[];
  while(proto&&proto!==Object.prototype){methods.push(...Object.getOwnPropertyNames(proto));proto=Object.getPrototypeOf(proto);}
  res.allMethods=[...new Set(methods)].filter(x=>/apply|filter|save|esq|query|condition|load|update|publish|message|sandbox|section|accept|ok|click|button/i.test(x)).slice(0,80);
  // applyButton/saveButton props
  ['applyButton','saveButton','saveFolder','closeExtendedFilter','onApplyButtonClick','applyFilters','onSaveButtonClick'].forEach(k=>{
    try{const v=m[k];res['m_'+k]=v?(typeof v==='function'?'[fn]':(v.$className||v.id||typeof v)):'undef';}catch(e){res['m_'+k]='ERR';}
  });
  // model's parent/section refs
  ['parentViewModel','sectionViewModel','viewModel','sandbox','moduleInfo','filtersModule'].forEach(k=>{
    try{const v=m[k];res['ref_'+k]=v?(v.$className||v.id||typeof v):'undef';}catch(e){res['ref_'+k]='ERR';}
  });
  // buttons in container: find apply/save by text
  const btns=[];
  const walk=(it)=>{const arr=(it.items&&it.items.items)||(it.items&&it.items.getRange&&it.items.getRange())||[];arr.forEach(b=>{if(b&&/Button/.test(b.xtype||b.$className||'')){btns.push({id:b.id,text:(b.caption||b.text||'')+'' ,marker:b.markerValue||'',handler:typeof b.handler,scope:!!b.scope});}if(b&&b.items)walk(b);});};
  try{walk(c);}catch(e){res.walkErr=''+e;}
  res.buttons=btns;
  // fe own apply-ish methods
  res.feMethods=Object.getOwnPropertyNames(Object.getPrototypeOf(fe)).filter(x=>/apply|filter|save|update|accept|ok|click/i.test(x));
  return res;
});
console.log(JSON.stringify(out,null,1).slice(0,12000));
await browser.close();
