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
const out=await page.evaluate(()=>{
  const res={};
  res.getCmpFilteredit=!!Ext.getCmp('filteredit');
  // ComponentManager.all iteration
  try{
    const all=Ext.ComponentManager.all;
    res.cmType=all?(all.$className||all.constructor.name):null;
    res.cmLen=all?(all.length??(all.getCount?all.getCount():'?')):'?';
    const found=[];
    if(all&&all.items){all.items.forEach(c=>{if(c&&/FilterEdit|filteredit/i.test((c.xtype||'')+(c.$className||'')+(c.id||'')))found.push({id:c.id,xt:c.xtype||c.$className});});}
    else if(all&&typeof all.each==='function'){all.each(c=>{if(c&&/FilterEdit|filteredit/i.test((c.xtype||'')+(c.$className||'')+(c.id||'')))found.push({id:c.id,xt:c.xtype||c.$className});});}
    res.foundInCM=found.slice(0,10);
  }catch(e){res.cmErr=''+e;}
  // ComponentQuery attempts
  ['BPMSoft.controls.FilterEdit','filteredit','[xtype*=FilterEdit]','#filteredit'].forEach(q=>{
    try{const r=Ext.ComponentQuery.query(q);res['q_'+q]=r.length?(r.map(c=>({id:c.id,xt:c.xtype||c.$className}))):0;}catch(e){res['q_'+q]='ERR '+(''+e).slice(0,80);}
  });
  // count total components via query('*')
  try{res.totalQ=Ext.ComponentQuery.query('*').length;}catch(e){res.tqErr=''+e;}
  return res;
});
console.log(JSON.stringify(out,null,1).slice(0,8000));
await browser.close();
