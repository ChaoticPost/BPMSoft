import puppeteer from 'puppeteer';
import fs from 'fs';
import {boot,BASE,SECTION_HASH} from './filterkit.mjs';
const state=JSON.parse(fs.readFileSync('/tmp/bpmsoft-supervisor.state.json','utf8'));
const browser=await puppeteer.launch({headless:true,args:['--no-sandbox','--disable-blink-features=AutomationControlled','--window-size=1600,1000'],defaultViewport:{width:1600,height:1000}});
const page=await browser.newPage(); page.setDefaultTimeout(120000);
const errs=[];
page.on('pageerror',e=>errs.push('PAGEERROR: '+String(e.stack||e).slice(0,1500)));
page.on('console',m=>{const t=m.text();if(/error|Error|undefined|Cannot/i.test(t))errs.push('CONSOLE: '+t.slice(0,400));});
await boot(page,state);
await page.goto(BASE+'/Nui/ViewModule.aspx'+SECTION_HASH,{waitUntil:'domcontentloaded'});
await new Promise(r=>setTimeout(r,18000));
// activate grid view with real click
const pos=await page.evaluate(()=>{const b=document.getElementById('view-button-GridDataView-wrapperEl');if(!b)return null;const r=b.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};});
if(pos)await page.mouse.click(pos.x,pos.y);
await new Promise(r=>setTimeout(r,15000));
console.log('ERRS:',errs.length);
errs.slice(0,10).forEach(e=>console.log('---',e));
await browser.close();
