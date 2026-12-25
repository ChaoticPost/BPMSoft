import puppeteer from 'puppeteer';
import fs from 'fs';
const [, , stateFile] = process.argv;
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
await new Promise(r=>setTimeout(r,12000));
// scroll to force lazy render
await page.evaluate(async()=>{const el=document.scrollingElement||document.documentElement;for(let y=0;y<=el.scrollHeight;y+=400){el.scrollTop=y;await new Promise(r=>setTimeout(r,120));}});
await new Promise(r=>setTimeout(r,8000));
const info=await page.evaluate(()=>{
  const w=document.getElementById('DashboardGrid9d9b0199e31b');
  if(!w) return 'ABSENT';
  const txt=(w.innerText||'').replace(/\s+/g,' ');
  const rows=w.querySelectorAll('[class*=grid-row], tr, .grid-row, [data-item]').length;
  const cells=[...w.querySelectorAll('td, [class*=cell]')].map(c=>(c.innerText||'').trim()).filter(Boolean).slice(0,20);
  const html=w.innerHTML.length;
  return JSON.stringify({txt:txt.slice(0,800), rowEls:rows, cells, htmlLen:html});
});
console.log(info);
await browser.close();
