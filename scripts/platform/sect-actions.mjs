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
await new Promise(r=>setTimeout(r,12000));
// find toolbar buttons in section area and dump their text/markers
const btns=await page.evaluate(()=>{
  const scope=document.querySelector('[class*=section-module-v2],[class*=SectionModuleV2],[class*=grid-layout]')||document.body;
  return Array.from(scope.querySelectorAll('button,[class*=btn],[class*=t-btn],a')).filter(e=>e.offsetWidth>0).map(e=>({
    cls:(e.className||'').toString().slice(0,60),txt:(e.innerText||'').trim().slice(0,40),marker:e.getAttribute('data-item-marker')||'',title:e.title||''})).filter(x=>x.txt||x.marker).slice(0,50);
});
console.log(JSON.stringify(btns,null,1));
await browser.close();
