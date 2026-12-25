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
await new Promise(r=>setTimeout(r,12000));
const out=await page.evaluate(()=>{
  const res={};
  res.configKeys=Object.keys(window.BPMSoft.configuration||{}).slice(0,60);
  // look for sandbox/module registries
  const g=window;
  res.globals=Object.keys(g).filter(k=>/sandbox|module|viewmodel|terrasoft|bpmsoft/i.test(k));
  // AMD require cache
  try{
    if(window.require&&require.s&&require.s.contexts){
      const ctx=require.s.contexts._;
      res.definedCount=ctx.defined?Object.keys(ctx.defined).length:0;
      res.moduleSample=ctx.defined?Object.keys(ctx.defined).filter(k=>/Section|Filter|View/i.test(k)).slice(0,30):[];
    }
  }catch(e){res.reqErr=''+e;}
  // BPMSoft.configuration deep
  try{res.confSample=JSON.stringify(Object.keys(BPMSoft.configuration)).slice(0,500);}catch(e){}
  return res;
});
console.log(JSON.stringify(out,null,1).slice(0,6000));
await browser.close();
