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
    if(!/\.(js|json)|DataService|rest|ServiceModel/i.test(u))return;
    const t=await r.text();
    if(t && (t.includes('moduleEditId')||t.includes('cardSchema')||t.includes('EntityStructure'))) hits.push({url:u.slice(0,160),len:t.length,snip:t.slice(Math.max(0,t.indexOf('moduleEditId')-100),t.indexOf('moduleEditId')+200)});
  }catch(e){}
});
await boot(page,state);
await page.goto(BASE+'/Nui/ViewModule.aspx'+SECTION_HASH,{waitUntil:'domcontentloaded'});
await new Promise(r=>setTimeout(r,22000));
console.log('HITS:',hits.length);
hits.slice(0,15).forEach(h=>console.log('---',h.url,'len',h.len,'\n',h.snip.slice(0,300)));
await browser.close();
