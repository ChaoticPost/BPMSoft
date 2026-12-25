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
await page.evaluate(()=>{location.hash='#DashboardsModule'});
await page.waitForFunction(()=>document.body.innerText.includes('ProfIT.'),{timeout:120000});
await new Promise(r=>setTimeout(r,8000));
// find clickable tab header with text ProfIT. Активация когорт
const info=await page.evaluate(()=>{
  const cands=Array.from(document.querySelectorAll('*')).filter(e=>e.offsetWidth>0&&(e.innerText||'').trim()==='ProfIT. Активация когорт');
  return cands.map(e=>({tag:e.tagName,cls:(e.className||'').toString().slice(0,80),role:e.getAttribute('role'),tabid:e.getAttribute('tabid'),childCount:e.children.length}));
});
console.log(JSON.stringify(info,null,1));
await browser.close();
