import puppeteer from 'puppeteer';
import fs from 'fs';
const state = JSON.parse(fs.readFileSync('/tmp/bpmsoft-supervisor.state.json','utf8'));
const BASE='https://study-mirea389.cloudbpm.ru';
const browser=await puppeteer.launch({headless:true,args:['--no-sandbox','--disable-blink-features=AutomationControlled','--window-size=1600,1000'],defaultViewport:{width:1600,height:1000}});
const page=await browser.newPage(); page.setDefaultTimeout(120000);
await page.setCookie(...state.cookies);
await page.goto(BASE+'/Nui/ViewModule.aspx',{waitUntil:'domcontentloaded'});
await page.evaluate((e)=>{for(const {name,value} of e)localStorage.setItem(name,value)},state.origins[0].localStorage);
await page.reload({waitUntil:'domcontentloaded'});
await page.waitForFunction(()=>document.body.innerText.length>200,{timeout:120000});
await new Promise(r=>setTimeout(r,5000));
await page.evaluate(()=>{location.hash='#SectionModuleV2/ChuPromoCohortStat7386c037Section'});
await new Promise(r=>setTimeout(r,15000));
// dump section content area
const info=await page.evaluate(()=>{
  const grids=document.querySelectorAll('[class*=grid],[class*=Grid],[class*=section],[id*=Section]');
  const vis=Array.from(grids).filter(e=>e.offsetWidth>0).slice(0,20).map(e=>e.tagName+'.'+(e.className||'').toString().slice(0,60)+'::'+(e.innerText||'').slice(0,150).replace(/\n/g,' / '));
  const tabs=Array.from(document.querySelectorAll('[role=tab],.ts-tab,[class*=tab-item]')).filter(e=>e.offsetWidth>0).map(e=>(e.innerText||'').slice(0,40));
  return {vis,tabs,hash:location.hash};
});
console.log(JSON.stringify(info,null,1));
await page.screenshot({path:'/tmp/cohortsect2.png'});
await browser.close();
