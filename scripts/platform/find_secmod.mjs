import puppeteer from 'puppeteer';
import fs from 'fs';
import {boot,BASE,SECTION_HASH} from './filterkit.mjs';
const state=JSON.parse(fs.readFileSync('/tmp/bpmsoft-supervisor.state.json','utf8'));
const browser=await puppeteer.launch({headless:true,args:['--no-sandbox','--disable-blink-features=AutomationControlled']});
const page=await browser.newPage(); page.setDefaultTimeout(120000);
await boot(page,state);
await page.goto(BASE+'/Nui/ViewModule.aspx'+SECTION_HASH,{waitUntil:'domcontentloaded'});
await new Promise(r=>setTimeout(r,15000));
// find the module URL via require registry / script tags
const mods=await page.evaluate(()=>{
  const out=[];
  // check require.s.contexts for the module
  try{
    const req=window.require;
    if(req&&req.s&&req.s.contexts){
      Object.keys(req.s.contexts).forEach(c=>{
        const ctx=req.s.contexts[c];
        if(ctx.registry){Object.keys(ctx.registry).forEach(k=>{if(/CohortStat.*Section|SectionModuleV2_ChuPromo/i.test(k))out.push({ctx:c,name:k,url:ctx.registry[k]&&ctx.registry[k].uri});});}
      });
    }
  }catch(e){}
  // script tags
  document.querySelectorAll('script[src]').forEach(s=>{if(/Cohort|Section/i.test(s.src))out.push({tag:s.src.slice(-120)});});
  return out.slice(0,20);
});
console.log(JSON.stringify(mods,null,1));
await browser.close();
