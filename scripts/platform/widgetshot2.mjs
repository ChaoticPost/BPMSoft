// elementHandle.screenshot of widget container found via caption text.
// usage: node widgetshot2.mjs <state> <dashCaption> <widgetCaption> <outPng>
import puppeteer from 'puppeteer';
import fs from 'fs';
const [, , stateFile, dashCaption, widgetCaption, outPng] = process.argv;
const BASE='https://study-mirea389.cloudbpm.ru';
const state=JSON.parse(fs.readFileSync(stateFile,'utf8'));
const browser=await puppeteer.launch({headless:true,args:['--no-sandbox','--disable-blink-features=AutomationControlled'],defaultViewport:{width:1600,height:1000}});
const page=await browser.newPage(); page.setDefaultTimeout(150000);
await page.setCookie(...state.cookies);
await page.goto(BASE+'/Nui/ViewModule.aspx',{waitUntil:'domcontentloaded'});
await page.evaluate((e)=>{for(const {name,value} of e) localStorage.setItem(name,value)},state.origins[0].localStorage);
await page.reload({waitUntil:'domcontentloaded'});
await page.waitForFunction(()=>document.body.innerText.length>200,{timeout:150000});
await new Promise(r=>setTimeout(r,4000));
await page.evaluate(()=>{location.hash='#DashboardsModule'});
await page.waitForFunction(()=>document.body.innerText.includes('ProfIT'),{timeout:120000});
await new Promise(r=>setTimeout(r,8000));
await page.evaluate((txt)=>{
  const tabs=[...document.querySelectorAll('li.ts-box-sizing')];
  const tab=tabs.find(e=>(e.innerText||'').trim()===txt);
  if(tab) tab.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true}));
},dashCaption);
await new Promise(r=>setTimeout(r,12000));
// find caption element then climb to widget box
const handle=await page.evaluateHandle((wtxt)=>{
  const caps=[...document.querySelectorAll('*')].filter(e=>e.children.length<=2&&(e.innerText||'').trim()===wtxt&&e.offsetWidth>0);
  if(!caps.length) return null;
  let el=caps[caps.length-1];
  for(let i=0;i<14&&el;i++){
    const r=el.getBoundingClientRect();
    const cls=(el.className||'').toString();
    if(r.height>120&&r.width>280&&/widget|chart|grid|dashboard|panel|item|container/i.test(cls)) return el;
    el=el.parentElement;
  }
  return caps[caps.length-1].parentElement;
},widgetCaption);
const el=handle.asElement();
if(!el){ console.log('NOT FOUND'); await browser.close(); process.exit(1); }
const info=await el.evaluate(e=>({cls:(e.className||'').toString().slice(0,100),id:e.id||'',txt:(e.innerText||'').trim().slice(0,120)}));
console.log('EL:',JSON.stringify(info));
await el.scrollIntoView();
await new Promise(r=>setTimeout(r,1500));
await el.screenshot({path:outPng});
console.log('SAVED',outPng);
await browser.close();
