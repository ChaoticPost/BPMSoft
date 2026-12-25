// Screenshot the whole widget card (caption+body): find caption label, climb until container
// whose innerText includes caption AND has chart/grid child or height>200.
// usage: node widgetshot3.mjs <state> <dashCaption> <widgetCaption> <outPng>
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
const handle=await page.evaluateHandle((wtxt)=>{
  const caps=[...document.querySelectorAll('*')].filter(e=>e.children.length<=2&&(e.innerText||'').trim()===wtxt&&e.offsetWidth>0);
  if(!caps.length) return null;
  let el=caps[caps.length-1];
  // climb until element contains caption text AND is tall enough to include body
  for(let i=0;i<16&&el;i++){
    const r=el.getBoundingClientRect();
    const t=(el.innerText||'');
    if(r.height>220&&r.width>350&&t.includes(wtxt)) return el;
    el=el.parentElement;
  }
  return caps[caps.length-1].parentElement;
},widgetCaption);
const el=handle.asElement();
if(!el){ console.log('NOT FOUND'); await browser.close(); process.exit(1); }
const info=await el.evaluate(e=>({cls:(e.className||'').toString().slice(0,110),id:e.id||'',txt:(e.innerText||'').trim().slice(0,140)}));
console.log('EL:',JSON.stringify(info));
await el.scrollIntoView({block:'center'});
await new Promise(r=>setTimeout(r,2000));
await el.screenshot({path:outPng});
console.log('SAVED',outPng);
await browser.close();
