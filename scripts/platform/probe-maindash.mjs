import puppeteer from 'puppeteer';
import fs from 'fs';
const state = JSON.parse(fs.readFileSync('/tmp/bpmsoft-supervisor.state.json','utf8'));
const browser = await puppeteer.launch({headless:true,args:['--no-sandbox','--disable-blink-features=AutomationControlled'],defaultViewport:{width:1600,height:1000}});
const page = await browser.newPage();
page.setDefaultTimeout(150000);
await page.setCookie(...state.cookies);
await page.goto('https://study-mirea389.cloudbpm.ru/Nui/ViewModule.aspx',{waitUntil:'domcontentloaded'});
await page.evaluate((e)=>{for(const {name,value} of e) localStorage.setItem(name,value)},state.origins[0].localStorage);
await page.reload({waitUntil:'domcontentloaded'});
await page.waitForFunction(()=>document.body.innerText.length>200,{timeout:150000});
await new Promise(r=>setTimeout(r,4000));
await page.evaluate(()=>{location.hash='#DashboardsModule'});
await page.waitForFunction(()=>document.body.innerText.includes('ProfIT.'),{timeout:120000});
await new Promise(r=>setTimeout(r,8000));
await page.evaluate(()=>{
  const tabs=[...document.querySelectorAll('li.ts-box-sizing')];
  const t=tabs.find(e=>(e.innerText||'').trim()==='ProfIT. Контроль данных');
  if(t) t.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true}));
});
await new Promise(r=>setTimeout(r,8000));
const info = await page.evaluate(()=>{
  const main=document.querySelector('[data-item-marker="mainDashboardPage"]');
  if(!main) return 'no mainDashboardPage';
  // climb to a container that includes header
  let p=main;
  for(let i=0;i<8 && p.parentElement;i++){ p=p.parentElement; if((p.innerText||'').includes('Контроль данных')) break; }
  return {html:p.outerHTML.slice(0,12000)};
});
fs.writeFileSync('/tmp/bpmsoft-maindash.html', info.html||'');
console.log((info.html||'').slice(0,6000));
await browser.close();
