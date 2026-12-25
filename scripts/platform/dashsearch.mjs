import puppeteer from 'puppeteer';
import fs from 'fs';
const state = JSON.parse(fs.readFileSync('/tmp/bpmsoft-supervisor.state.json','utf8'));
const BASE='https://study-mirea389.cloudbpm.ru';
const browser=await puppeteer.launch({headless:true,args:['--no-sandbox','--disable-blink-features=AutomationControlled','--window-size=1600,1400'],defaultViewport:{width:1600,height:1400}});
const page=await browser.newPage(); page.setDefaultTimeout(120000);
await page.setCookie(...state.cookies);
await page.goto(BASE+'/Nui/ViewModule.aspx',{waitUntil:'domcontentloaded'});
await page.evaluate((e)=>{for(const {name,value} of e)localStorage.setItem(name,value)},state.origins[0].localStorage);
await page.reload({waitUntil:'domcontentloaded'});
await page.waitForFunction(()=>document.body.innerText.length>200,{timeout:120000});
await new Promise(r=>setTimeout(r,5000));
await page.evaluate(()=>{location.hash='#DashboardsModule'});
await page.waitForFunction(()=>document.body.innerText.includes('ProfIT.'),{timeout:120000});
await new Promise(r=>setTimeout(r,10000));
// click SearchDashboardButton
const r=await page.evaluate(()=>{
  const b=document.querySelector('[data-item-marker="SearchDashboardButton"]');
  if(!b)return 'nobtn';
  b.dispatchEvent(new MouseEvent('click',{bubbles:true}));
  return 'clicked';
});
console.log('search btn:',r);
await new Promise(r=>setTimeout(r,3000));
// find search input and type
const inp=await page.evaluate(()=>{
  const inputs=Array.from(document.querySelectorAll('input')).filter(e=>e.offsetWidth>0);
  return inputs.map(e=>({ph:e.placeholder,type:e.type,id:e.id,cls:(e.className||'').slice(0,40)}));
});
console.log('inputs:',JSON.stringify(inp));
await page.screenshot({path:'/tmp/dashsearch.png'});
await browser.close();
