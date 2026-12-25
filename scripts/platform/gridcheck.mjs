import puppeteer from 'puppeteer';
import fs from 'fs';
import {boot,BASE,SECTION_HASH} from './filterkit.mjs';
const state=JSON.parse(fs.readFileSync('/tmp/bpmsoft-supervisor.state.json','utf8'));
const browser=await puppeteer.launch({headless:true,args:['--no-sandbox','--disable-blink-features=AutomationControlled','--window-size=1600,1000'],defaultViewport:{width:1600,height:1000}});
const page=await browser.newPage(); page.setDefaultTimeout(120000);
const errs=[];
page.on('pageerror',e=>errs.push(String(e.stack||e).slice(0,600)));
await boot(page,state);
await page.goto(BASE+'/Nui/ViewModule.aspx'+SECTION_HASH,{waitUntil:'domcontentloaded'});
await new Promise(r=>setTimeout(r,18000));
const pos=await page.evaluate(()=>{const b=document.getElementById('view-button-GridDataView-wrapperEl');if(!b)return null;const r=b.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};});
if(pos)await page.mouse.click(pos.x,pos.y);
await new Promise(r=>setTimeout(r,20000));
const info=await page.evaluate(()=>{
  const grid=document.querySelector('.grid-listed');
  if(!grid)return {err:'no grid'};
  const body=grid.querySelector('.grid-body, .x-grid-body, [class*="body"]');
  // find all descendant divs that look like rows (have grid-cols children)
  const all=grid.querySelectorAll('div');
  let rowCandidates=0, sample='';
  all.forEach(d=>{if(d.children.length>=3&&d.className.includes('grid'))rowCandidates++;});
  // dump classes of direct children of grid body area
  const kids=[...grid.children].map(c=>c.className).slice(0,10);
  // look for elements containing cohort names
  const hasNames=document.body.innerText.includes('2026-10 GAME')||document.body.innerText.includes('2026-12 TEST');
  return {kids, rowCandidates, hasNames, textSample: document.body.innerText.match(/2026-\d\d (GAME|TEST)/g)};
});
console.log('GRID INFO:',JSON.stringify(info,null,1));
console.log('ERRORS:',errs.length); errs.slice(0,5).forEach(e=>console.log('---',e));
await page.screenshot({path:'/tmp/gridcheck.png',fullPage:false});
await browser.close();
