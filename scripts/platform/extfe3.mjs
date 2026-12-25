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
  const pos=await page.evaluate(()=>{
    let b=document.querySelector('[data-item-marker="filterButton"]');
    if(!b||!b.offsetWidth)b=document.querySelector('.filters-container-wrapClass [class*=btn], .filters-container-wrapClass');
    if(!b||!b.offsetWidth)return null;const r=b.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};
  });
  if(pos){await page.mouse.click(pos.x,pos.y);await new Promise(r=>setTimeout(r,2500));
  const mi=await page.evaluate(()=>{const items=Array.from(document.querySelectorAll('.menu-wrap li')).filter(li=>li.offsetWidth&&li.offsetHeight);const it=items.find(e=>(e.innerText||'').includes('Добавить условие'));if(!it)return null;const r=it.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};});
  if(mi){await page.mouse.click(mi.x,mi.y);await new Promise(r=>setTimeout(r,6000));}}
}
// find the FilterEdit component dynamically (id may vary)
const feId=await page.evaluate(()=>{
  const c=Ext.getCmp('filteredit');
  if(!c||!c.items)return null;
  const items=c.items.items||c.items.getRange&&c.items.getRange()||[];
  const fe=items.find(i=>/FilterEdit/.test(i.xtype||i.$className||''));
  return fe?fe.id:null;
});
console.log('FE ID:',feId);
const out=await page.evaluate((fid)=>{
  const res={};
  const fe=Ext.getCmp(fid);
  if(!fe)return {err:'no fe '+fid};
  const fm=fe.filterManager;
  res.fmExists=!!fm;
  // filters tree: walk fm.filters
  const describe=(node,depth)=>{
    if(!node||depth>5)return null;
    const o={t:node.type||node.nodeType||node.$className||typeof node};
    for(const k of ['name','columnName','caption','comparisonType','filterType','logicalOperation','isEnabled','isNeedBindEvents','rightExpression','leftExpression','key','id','entitySchemaName']){
      try{if(node[k]!==undefined)o[k]=(typeof node[k]==='object'&&node[k]!==null)?('[obj '+(node[k].$className||node[k].constructor.name)+']'):node[k];}catch(e){}
    }
    // children
    const kids=node.filters||node.items||node.children||node.rules;
    if(kids){const arr=Array.isArray(kids)?kids:(kids.items||kids.getRange&&kids.getRange()||[]);if(arr.length)o.kids=arr.map(k=>describe(k,depth+1));}
    return o;
  };
  try{res.fmFilters=describe(fm.filters,0);}catch(e){res.dErr=''+e;}
  try{res.feFilters=describe(fe.filters,0);}catch(e){}
  // model methods containing apply/save/filter
  const m=fe.model;
  res.modelMeths=Object.getOwnPropertyNames(Object.getPrototypeOf(m)).filter(x=>/apply|filter|esq|condition|save|load|set|get/i.test(x)).slice(0,60);
  // fm serializeFilters signature test (dry)
  try{res.serLen=fm.serializeFilters?(''+fm.serializeFilters).length:'no';}catch(e){}
  return res;
},feId);
console.log(JSON.stringify(out,null,1).slice(0,12000));
await browser.close();
