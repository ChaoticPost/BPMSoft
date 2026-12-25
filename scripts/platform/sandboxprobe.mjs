import puppeteer from 'puppeteer';
import fs from 'fs';
const state = JSON.parse(fs.readFileSync('/tmp/bpmsoft-supervisor.state.json','utf8'));
const BASE='https://study-mirea389.cloudbpm.ru';
const browser=await puppeteer.launch({headless:true,args:['--no-sandbox','--disable-blink-features=AutomationControlled','--window-size=1600,1400'],defaultViewport:{width:1600,height:1400}});
const page=await browser.newPage(); page.setDefaultTimeout(120000);
await page.setCookie(...state.cookies);
await page.goto(BASE+'/Nui/ViewModule.aspx',{waitUntil:'domcontentloaded'});
await page.evaluate((e)=>{for(const {name,value} of e)localStorage.setItem(name,value)},state.origins[0].localStorage);
await page.reload({waitUntil:'domcontentloaded'});
await page.waitForFunction(()=>document.body.innerText.length>200,{timeout:120000});
await new Promise(r=>setTimeout(r,5000));
await page.evaluate(()=>{location.hash='#DashboardsModule'});
await page.waitForFunction(()=>document.body.innerText.includes('ProfIT.'),{timeout:120000});
await new Promise(r=>setTimeout(r,10000));
await page.evaluate(()=>{
  const lis=Array.from(document.querySelectorAll('li.ts-box-sizing'));
  const li=lis.find(e=>(e.innerText||'').trim()==='ProfIT. Активация когорт');
  if(li)(li.querySelector('a,div,span')||li).dispatchEvent(new MouseEvent('click',{bubbles:true}));
});
try{await page.waitForFunction(()=>document.body.innerText.includes('R-3.'),{timeout:60000});}catch(e){}
await new Promise(r=>setTimeout(r,6000));
const res=await page.evaluate(()=>{
  const out={};
  try{
    // find the sandbox - BPMSoft.sandbox or via require
    const sb=(window.BPMSoft&&window.BPMSoft.sandbox)||null;
    out.hasBPMSoft=!!window.BPMSoft;
    out.sandboxFound=!!sb;
    if(sb){
      try{out.sectionFilterModuleId=sb.publish('GetSectionFilterModuleId');}catch(e){out.e1=e.message;}
      try{out.extFilterModuleId=sb.publish('GetExtendedFilterModuleId');}catch(e){out.e2=e.message;}
    }
    // also try requirejs sandbox
    try{
      const req=window.require||window.requirejs;
      if(req){req(['sandbox'],s=>{out.sandboxModule=!!s;out.sandboxKeys=Object.keys(s).slice(0,20);});}
    }catch(e){out.e3=e.message;}
  }catch(e){out.err=e.message;}
  return out;
});
console.log(JSON.stringify(res,null,1));
await browser.close();
