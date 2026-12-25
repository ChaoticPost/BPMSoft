import puppeteer from 'puppeteer';
import fs from 'fs';
import {boot,BASE,SECTION_HASH} from './filterkit.mjs';
const state=JSON.parse(fs.readFileSync('/tmp/bpmsoft-supervisor.state.json','utf8'));
const browser=await puppeteer.launch({headless:true,args:['--no-sandbox','--disable-blink-features=AutomationControlled','--window-size=1600,1000'],defaultViewport:{width:1600,height:1000}});
const page=await browser.newPage(); page.setDefaultTimeout(120000);
const urls=[];
page.on('response',r=>{const u=r.url();if(/Structure|SchemaManager|EntitySchema|Portal|Configuration/i.test(u))urls.push(r.status()+' '+u.slice(0,200));});
await boot(page,state);
await page.goto(BASE+'/Nui/ViewModule.aspx'+SECTION_HASH,{waitUntil:'domcontentloaded'});
await new Promise(r=>setTimeout(r,20000));
const cfg=await page.evaluate(()=>{
  const c=BPMSoft.configuration||{};
  return {keys:Object.keys(c).filter(k=>/truct|chema|odule/i.test(k)),
    esCount: c.EntityStructure?Object.keys(c.EntityStructure).length:'none',
    hasLoader: typeof BPMSoft.EntitySchemaManager};
});
console.log('CFG:',JSON.stringify(cfg));
console.log('URLS:'); urls.slice(0,40).forEach(u=>console.log(' ',u));
await browser.close();
