import puppeteer from 'puppeteer';
import fs from 'fs';
import {boot,BASE,SECTION_HASH} from './filterkit.mjs';
const state=JSON.parse(fs.readFileSync('/tmp/bpmsoft-supervisor.state.json','utf8'));
const browser=await puppeteer.launch({headless:true,args:['--no-sandbox','--disable-blink-features=AutomationControlled','--window-size=1600,1000'],defaultViewport:{width:1600,height:1000}});
const page=await browser.newPage(); page.setDefaultTimeout(120000);
await boot(page,state);
await page.goto(BASE+'/Nui/ViewModule.aspx'+SECTION_HASH,{waitUntil:'domcontentloaded'});
await new Promise(r=>setTimeout(r,15000));
// ensure grid view
await page.evaluate(()=>{const b=document.getElementById('view-button-GridDataView-wrapperEl');b&&b.dispatchEvent(new MouseEvent('click',{bubbles:true}));});
await new Promise(r=>setTimeout(r,10000));
const info=await page.evaluate(()=>{
  const markers={};
  document.querySelectorAll('[data-item-marker]').forEach(e=>{const m=e.getAttribute('data-item-marker');markers[m]=(markers[m]||0)+1;});
  const filterEls={
    filterButton:!!document.querySelector('[data-item-marker="filterButton"]'),
    filtersContainer:!!document.querySelector('.filters-container-wrapClass'),
    filtereditCmp:!!Ext.getCmp('filteredit'),
    funnel:document.querySelectorAll('[class*=filter],[class*=Filter],[class*=funnel],[class*=quickfilter]').length
  };
  // find visible filter-ish buttons text
  const btns=Array.from(document.querySelectorAll('[class*=btn],[role=button]')).filter(e=>{const r=e.getBoundingClientRect();return r.width>15&&r.height>15&&/фильтр|filter/i.test((e.innerText||'')+(e.className||''));}).map(e=>({t:(e.innerText||'').slice(0,40),c:(e.className||'').slice(0,80)}));
  return {markers:Object.keys(markers).filter(k=>/filter|Filter/.test(k)),filterEls,btns:btns.slice(0,10)};
});
console.log(JSON.stringify(info,null,1));
await page.screenshot({path:'/tmp/filterdbg.png'});
await browser.close();
