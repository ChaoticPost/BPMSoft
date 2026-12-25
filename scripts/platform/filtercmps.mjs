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
await new Promise(r=>setTimeout(r,15000));
await page.evaluate(()=>{const b=document.getElementById('view-button-GridDataView-wrapperEl');b&&b.dispatchEvent(new MouseEvent('click',{bubbles:true}));});
await new Promise(r=>setTimeout(r,8000));
let ph=await page.evaluate(()=>{const e=document.getElementById('filteredit');return e?e.offsetHeight:0;});
if(ph<100){
  const pos=await page.evaluate(()=>{const b=document.querySelector('[data-item-marker="filterButton"]');if(!b||!b.offsetWidth)return null;const r=b.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};});
  await page.mouse.click(pos.x,pos.y);await new Promise(r=>setTimeout(r,2500));
  const mi=await page.evaluate(()=>{const items=Array.from(document.querySelectorAll('.menu-wrap li')).filter(li=>li.offsetWidth&&li.offsetHeight);const it=items.find(e=>(e.innerText||'').includes('Добавить условие'));if(!it)return null;const r=it.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};});
  if(mi){await page.mouse.click(mi.x,mi.y);await new Promise(r=>setTimeout(r,6000));}
}
const out=await page.evaluate(()=>{
  const res=[];
  if(!window.Ext)return 'NOEXT';
  // find component for the add-condition span
  const span=document.querySelector('.filteredit-group-rules-add');
  const grp=document.querySelector('.filteredit-group');
  const fe=document.getElementById('filteredit');
  [span,grp,fe].forEach((el,i)=>{
    if(!el)return;
    let c=null;
    try{c=Ext.getCmp(el.id);}catch(e){}
    if(!c&&el.id){/* try component query by element */}
    res.push({i,elId:el.id||'(no id)',cmp:c?{id:c.id,xtype:c.xtype||c.$className,meths:Object.getOwnPropertyNames(Object.getPrototypeOf(c)).filter(m=>/cond|rule|add|filter/i.test(m)).slice(0,20)}:null});
  });
  // also walk up: find any component whose el contains the span
  try{
    const all=Ext.ComponentQuery.query('*');
    const hits=[];
    for(const c of all){try{if(c.el&&c.el.dom&&span&&c.el.dom.contains(span)){hits.push({id:c.id,xtype:c.xtype||c.$className,methods:Object.getOwnPropertyNames(Object.getPrototypeOf(c)).filter(m=>/cond|rule|add|click|filter/i.test(m)).slice(0,25)});}}catch(e){}}
    res.push({containers:hits.slice(0,8)});
  }catch(e){res.push({err:''+e});}
  return res;
});
console.log(JSON.stringify(out,null,1).slice(0,9000));
await browser.close();
