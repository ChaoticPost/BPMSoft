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
const dump=()=>page.evaluate(()=>Array.from(document.querySelectorAll('li.ts-box-sizing')).map(e=>(e.innerText||'').trim()).filter(Boolean));
console.log('PAGE1:',JSON.stringify(await dump()));
// click pagination "2"
const p2=await page.evaluate(()=>{
  const els=Array.from(document.querySelectorAll('a,li,span,div'));
  const el=els.find(e=>(e.innerText||'').trim()==='2'&&e.offsetWidth>0);
  if(!el)return{found:false};
  el.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true}));
  return{found:true,tag:el.tagName,cls:(el.className||'').toString().slice(0,80)};
});
console.log('P2 click:',JSON.stringify(p2));
await new Promise(r=>setTimeout(r,5000));
console.log('PAGE2:',JSON.stringify(await dump()));
await browser.close();
