import puppeteer from 'puppeteer';
import fs from 'fs';
const state = JSON.parse(fs.readFileSync('/tmp/bpmsoft-supervisor.state.json','utf8'));
const browser = await puppeteer.launch({headless:true,args:['--no-sandbox','--disable-blink-features=AutomationControlled'],defaultViewport:{width:1600,height:1000}});
const page = await browser.newPage();
page.setDefaultTimeout(120000);
await page.setCookie(...state.cookies);
await page.goto('https://study-mirea389.cloudbpm.ru/Nui/ViewModule.aspx',{waitUntil:'domcontentloaded'});
await page.evaluate((e)=>{for(const {name,value} of e) localStorage.setItem(name,value)},state.origins[0].localStorage);
await page.reload({waitUntil:'domcontentloaded'});
await page.waitForFunction(()=>document.body.innerText.length>200,{timeout:120000});
await new Promise(r=>setTimeout(r,4000));
await page.evaluate(()=>{location.hash='#DashboardsModule'});
await new Promise(r=>setTimeout(r,15000));
const tabs = await page.evaluate(()=>{
  return [...document.querySelectorAll('li.ts-tabpanel-item, [class*=tabpanel] li, [class*=tab] a, [role=tab]')].map(e=>({
    tag:e.tagName, cls:(e.className||'').toString().slice(0,80), text:(e.innerText||'').trim().slice(0,60), vis:!!e.offsetWidth
  })).filter(t=>t.vis && t.text);
});
console.log(JSON.stringify(tabs,null,1));
await browser.close();
