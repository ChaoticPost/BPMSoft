import puppeteer from 'puppeteer';
import fs from 'fs';
const state = JSON.parse(fs.readFileSync('/tmp/bpmsoft-supervisor.state.json','utf8'));
const BASE='https://study-mirea389.cloudbpm.ru';
const DID='f0723bc9-799c-486f-8724-5057d08a5d57';
const hashes=[
 '#DashboardModuleV2/'+DID,
 '#DashboardsModule/'+DID,
 '#CardModuleV2/SysDashboard/'+DID,
 '#SectionModuleV2/SysDashboard/'+DID,
];
const browser=await puppeteer.launch({headless:true,args:['--no-sandbox','--disable-blink-features=AutomationControlled','--window-size=1600,1000'],defaultViewport:{width:1600,height:1000}});
const page=await browser.newPage(); page.setDefaultTimeout(120000);
await page.setCookie(...state.cookies);
await page.goto(BASE+'/Nui/ViewModule.aspx',{waitUntil:'domcontentloaded'});
await page.evaluate((e)=>{for(const {name,value} of e)localStorage.setItem(name,value)},state.origins[0].localStorage);
await page.reload({waitUntil:'domcontentloaded'});
await page.waitForFunction(()=>document.body.innerText.length>200,{timeout:120000});
await new Promise(r=>setTimeout(r,5000));
for(const h of hashes){
  await page.evaluate((hh)=>{location.hash=hh},h);
  await new Promise(r=>setTimeout(r,9000));
  const txt=await page.evaluate(()=>(document.body.innerText||'').replace(/\s+/g,' ').slice(0,1200));
  const hasR3=txt.includes('R-3')||txt.includes('активац');
  console.log('===',h,'| R3?',hasR3);
  console.log(txt.slice(0,400));
}
await browser.close();
