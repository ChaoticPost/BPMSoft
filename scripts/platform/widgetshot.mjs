// Open DashboardsModule, click dashboard tab, screenshot widget containing caption text.
// usage: node widgetshot.mjs <state> <dashCaption> <widgetCaption> <outPng> [fullToo]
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
// click dashboard tab
const clicked=await page.evaluate((txt)=>{
  const tabs=[...document.querySelectorAll('li.ts-box-sizing')];
  const tab=tabs.find(e=>(e.innerText||'').trim()===txt);
  if(!tab) return {found:false};
  tab.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true}));
  return {found:true};
},dashCaption);
console.log('TAB:',JSON.stringify(clicked));
await new Promise(r=>setTimeout(r,12000));
// scroll widget into view then screenshot its container
const shot=await page.evaluate((wtxt)=>{
  // find element whose own text equals widget caption (the caption label)
  const caps=[...document.querySelectorAll('*')].filter(e=>e.children.length<=2&&(e.innerText||'').trim()===wtxt&&e.offsetWidth>0);
  if(!caps.length) return {found:false};
  // climb to widget container: look for ancestor with chart/grid/dashboard class or reasonable size
  let el=caps[caps.length-1];
  let box=null;
  for(let i=0;i<12&&el;i++){
    const r=el.getBoundingClientRect();
    const cls=(el.className||'').toString();
    if(r.height>150&&r.width>300&&/widget|chart|grid|dashboard|panel|item/i.test(cls+ (el.id||''))) { box=el; break; }
    el=el.parentElement;
  }
  if(!box) box=caps[caps.length-1].closest('div');
  box.scrollIntoView({block:'center'});
  const r=box.getBoundingClientRect();
  return {found:true,x:r.x,y:r.y,w:r.width,h:r.height,cls:(box.className||'').toString().slice(0,100),id:box.id||''};
},widgetCaption);
console.log('WIDGET:',JSON.stringify(shot));
await new Promise(r=>setTimeout(r,2500));
if(shot.found){
  const clip={x:Math.max(0,shot.x-10),y:Math.max(0,shot.y-10),width:Math.min(shot.w+20,1580),height:Math.min(shot.h+20,900)};
  await page.screenshot({path:outPng,clip});
  console.log('SAVED',outPng);
}
await browser.close();
