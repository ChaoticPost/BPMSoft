import puppeteer from 'puppeteer';
import fs from 'fs';
const [, , stateFile, outPng] = process.argv;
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
await page.evaluate(()=>{
  const tabs=[...document.querySelectorAll('li.ts-box-sizing')];
  const tab=tabs.find(e=>(e.innerText||'').trim()==='ProfIT. Активация когорт');
  if(tab) tab.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true}));
});
await new Promise(r=>setTimeout(r,10000));
await page.evaluate(async()=>{const el=document.scrollingElement||document.documentElement;for(let y=0;y<=el.scrollHeight;y+=400){el.scrollTop=y;await new Promise(r=>setTimeout(r,150));}});
await new Promise(r=>setTimeout(r,8000));
// find "Показать больше" inside the widget and click it
const clicked=await page.evaluate(()=>{
  const w=document.getElementById('DashboardGrid9d9b0199e31b');
  if(!w) return 'no-widget';
  const els=[...w.querySelectorAll('*')].filter(e=>e.offsetWidth>0&&/Показать больше/.test(e.innerText||'')&&e.children.length<4);
  if(!els.length) return 'no-btn';
  const el=els[els.length-1];
  el.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true}));
  return 'clicked:'+el.tagName+'.'+(el.className||'').toString().slice(0,50);
});
console.log('CLICK:',clicked);
await new Promise(r=>setTimeout(r,6000));
const txt=await page.evaluate(()=>{
  const w=document.getElementById('DashboardGrid9d9b0199e31b');
  return w?(w.innerText||'').replace(/\s+/g,' ').slice(0,500):'gone';
});
console.log('AFTER:',txt);
const handle=await page.evaluateHandle(()=>document.getElementById('DashboardGrid9d9b0199e31b'));
const el=handle.asElement();
if(el){await el.scrollIntoView({block:'center'});await new Promise(r=>setTimeout(r,1200));await el.screenshot({path:outPng});console.log('SAVED',outPng);}
await browser.close();
