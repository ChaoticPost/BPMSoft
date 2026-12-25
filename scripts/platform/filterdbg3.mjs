import puppeteer from 'puppeteer';
import fs from 'fs';
import {boot,BASE,SECTION_HASH} from './filterkit.mjs';
const state=JSON.parse(fs.readFileSync('/tmp/bpmsoft-supervisor.state.json','utf8'));
const browser=await puppeteer.launch({headless:true,args:['--no-sandbox','--disable-blink-features=AutomationControlled','--window-size=1600,1000'],defaultViewport:{width:1600,height:1000}});
const page=await browser.newPage(); page.setDefaultTimeout(120000);
const errs=[];
page.on('pageerror',e=>errs.push(String(e).slice(0,300)));
await boot(page,state);
await page.goto(BASE+'/Nui/ViewModule.aspx'+SECTION_HASH,{waitUntil:'domcontentloaded'});
await new Promise(r=>setTimeout(r,15000));
await page.evaluate(()=>{const b=document.getElementById('view-button-GridDataView-wrapperEl');b&&b.dispatchEvent(new MouseEvent('click',{bubbles:true}));});
await new Promise(r=>setTimeout(r,10000));
errs.length=0;
const pos=await page.evaluate(()=>{const b=document.querySelector('[data-item-marker="filterButton"]');if(!b)return null;const r=b.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};});
if(pos)await page.mouse.click(pos.x,pos.y);
await new Promise(r=>setTimeout(r,8000));
const dom=await page.evaluate(()=>{
  const all=Array.from(document.querySelectorAll('div')).filter(e=>{const r=e.getBoundingClientRect();return r.width>200&&r.height>200&&/filter|Filter/.test(e.className||'')&&e.offsetWidth;});
  const modals=document.querySelectorAll('.x-window,.modalbox,[class*=modal],[class*=popup]').length;
  const fe=Ext.getCmp('filteredit');
  // any component with 'filter' in id
  const cmps=[];Ext.ComponentQuery&&Ext.ComponentQuery.query('[xtype*=filter],[id*=filter],[itemId*=filter]').forEach(c=>cmps.push({id:c.id,xtype:c.xtype,vis:!!c.el&&!!c.el.dom.offsetWidth}));
  return {filterDivs:all.slice(0,5).map(e=>({id:e.id,c:(e.className||'').slice(0,70)})),modals,fe:!!fe,cmps:cmps.slice(0,10)};
});
console.log('DOM:',JSON.stringify(dom,null,1));
console.log('ERRS:',errs.slice(0,8));
await browser.close();
