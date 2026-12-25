import puppeteer from 'puppeteer';
import fs from 'fs';
const state = JSON.parse(fs.readFileSync('/tmp/bpmsoft-supervisor.state.json','utf8'));
const BASE='https://study-mirea389.cloudbpm.ru';
const browser=await puppeteer.launch({headless:true,args:['--no-sandbox','--disable-blink-features=AutomationControlled']});
const page=await browser.newPage(); page.setDefaultTimeout(120000);
await page.setCookie(...state.cookies);
await page.goto(BASE+'/Nui/ViewModule.aspx',{waitUntil:'domcontentloaded'});
await page.evaluate((e)=>{for(const {name,value} of e)localStorage.setItem(name,value)},state.origins[0].localStorage);
await page.reload({waitUntil:'domcontentloaded'});
await page.waitForFunction(()=>document.body.innerText.length>200,{timeout:120000});
await new Promise(r=>setTimeout(r,6000));
const res=await page.evaluate(()=>{
  const ms=(window.BPMSoft&&BPMSoft.configuration&&BPMSoft.configuration.ModuleStructure)||{};
  const d=ms.Dashboard||{};
  return {dashboardModuleId:d.moduleId, keys:Object.keys(ms).slice(0,40)};
});
console.log(JSON.stringify(res,null,1));
await browser.close();
