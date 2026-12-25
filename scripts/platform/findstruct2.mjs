import puppeteer from 'puppeteer';
import fs from 'fs';
import {boot,BASE,SECTION_HASH} from './filterkit.mjs';
const state=JSON.parse(fs.readFileSync('/tmp/bpmsoft-supervisor.state.json','utf8'));
const browser=await puppeteer.launch({headless:true,args:['--no-sandbox','--disable-blink-features=AutomationControlled','--window-size=1600,1000'],defaultViewport:{width:1600,height:1000}});
const page=await browser.newPage(); page.setDefaultTimeout(120000);
const hits=[];
page.on('response',async r=>{
  try{
    const u=r.url();
    const t=await r.text();
    if(t && t.includes('moduleEditId')) hits.push({url:u,len:t.length});
  }catch(e){}
});
await boot(page,state);
await page.goto(BASE+'/Nui/ViewModule.aspx'+SECTION_HASH,{waitUntil:'domcontentloaded'});
await new Promise(r=>setTimeout(r,22000));
console.log('HITS with moduleEditId:',hits.length);
hits.forEach(h=>console.log(h.len,h.url.slice(0,180)));
await browser.close();
