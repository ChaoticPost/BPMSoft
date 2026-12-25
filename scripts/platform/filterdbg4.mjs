import puppeteer from 'puppeteer';
import fs from 'fs';
import {boot,BASE,SECTION_HASH} from './filterkit.mjs';
const state=JSON.parse(fs.readFileSync('/tmp/bpmsoft-supervisor.state.json','utf8'));
const browser=await puppeteer.launch({headless:true,args:['--no-sandbox','--disable-blink-features=AutomationControlled','--window-size=1600,1000'],defaultViewport:{width:1600,height:1000}});
const page=await browser.newPage(); page.setDefaultTimeout(120000);
await boot(page,state);
await page.goto(BASE+'/Nui/ViewModule.aspx'+SECTION_HASH,{waitUntil:'domcontentloaded'});
await new Promise(r=>setTimeout(r,15000));
await page.evaluate(()=>{const b=document.getElementById('view-button-GridDataView-wrapperEl');b&&b.dispatchEvent(new MouseEvent('click',{bubbles:true}));});
await new Promise(r=>setTimeout(r,10000));
const info=await page.evaluate(()=>{
  const fc=document.querySelector('.filters-container-wrapClass');
  if(!fc)return {err:'no container'};
  const kids=Array.from(fc.querySelectorAll('*')).filter(e=>{const r=e.getBoundingClientRect();return r.width>8&&r.height>8&&r.width<60;}).map(e=>{
    const r=e.getBoundingClientRect();
    return {tag:e.tagName,id:e.id,cls:(e.className&&e.className.baseVal!==undefined?e.className.baseVal:e.className||'').toString().slice(0,70),marker:e.getAttribute('data-item-marker'),x:Math.round(r.x),y:Math.round(r.y),w:Math.round(r.width)};
  });
  return {containerCls:fc.className,kids:kids.slice(0,25)};
});
console.log(JSON.stringify(info,null,1));
await browser.close();
