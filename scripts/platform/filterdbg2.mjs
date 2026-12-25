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
// click the filterButton marker
const pos=await page.evaluate(()=>{const b=document.querySelector('[data-item-marker="filterButton"]');if(!b)return null;const r=b.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2,vis:!!b.offsetWidth};});
console.log('filterButton pos:',JSON.stringify(pos));
if(pos&&pos.vis){await page.mouse.click(pos.x,pos.y);}
await new Promise(r=>setTimeout(r,6000));
const after=await page.evaluate(()=>{
  const c=Ext.getCmp('filteredit');
  const panels=Array.from(document.querySelectorAll('[class*=filter-edit],[class*=filteredit],[id*=filter]')).map(e=>({id:e.id,c:(e.className||'').slice(0,60),vis:!!e.offsetWidth})).slice(0,10);
  return {cmp:!!c, cmpItems:c?c.items&&c.items.items?c.items.items.length:'?':'none', panels,
    url:location.hash.slice(0,120)};
});
console.log('AFTER:',JSON.stringify(after,null,1));
await page.screenshot({path:'/tmp/filterdbg2.png'});
await browser.close();
