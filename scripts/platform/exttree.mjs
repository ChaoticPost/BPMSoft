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
  const res={extVer:window.Ext?Ext.version||Ext.getVersion?Ext.getVersion():'?':'NOEXT'};
  const fe=document.getElementById('filteredit');
  res.feExists=!!fe;res.feH=fe?fe.offsetHeight:0;
  if(!fe)return res;
  // find Ext component owning filteredit element via Ext.getCmp on various ids
  const ids=['filteredit','filteredit-t-comp564-wrap','filteredit-t-comp565-wrap'];
  // discover actual inner wrap id
  const wrap=fe.querySelector('[id^=filteredit-t-comp]');
  if(wrap)ids.push(wrap.id);
  const grp=fe.querySelector('.filteredit-group');
  if(grp&&grp.id)ids.push(grp.id);
  res.tryCmps={};
  ids.forEach(id=>{try{const c=Ext.getCmp(id);res.tryCmps[id]=c?{xtype:c.xtype||c.$className||c.self&&c.self.className,keys:Object.keys(c).filter(k=>/rule|filter|cond|item|value|model|store|viewmodel/i.test(k)).slice(0,25)}:null;}catch(e){res.tryCmps[id]='ERR '+e.message;}});
  // walk up DOM to find component via el.dom
  // Ext keeps component->el; reverse lookup: iterate all cmps? try ComponentManager
  try{
    const all=Ext.ComponentManager.all?Ext.ComponentManager.all.keys?Ext.ComponentManager.all.keys():[]:[];
    res.cmpCount=all.length;
    res.cmpIds=all.filter(id=>/filter|comp56|rule/i.test(id)).slice(0,40);
  }catch(e){res.cmErr=''+e;}
  return res;
});
console.log(JSON.stringify(out,null,1).slice(0,8000));
await browser.close();
