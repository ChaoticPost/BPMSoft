import puppeteer from 'puppeteer';
import fs from 'fs';
const [, , stateFile] = process.argv;
const BASE='https://study-mirea389.cloudbpm.ru';
const state=JSON.parse(fs.readFileSync(stateFile,'utf8'));
const browser=await puppeteer.launch({headless:true,args:['--no-sandbox','--disable-blink-features=AutomationControlled'],defaultViewport:{width:1600,height:1000}});
const page=await browser.newPage(); page.setDefaultTimeout(150000);
const hits=[];
page.on('response',async r=>{
  const u=r.url();
  if(!u.includes('SyncReply')) return;
  try{const t=await r.text(); if(t.includes('DashboardGrid9d9b0199e31b')) hits.push(t);}catch(e){}
});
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
for(const h of hits){
  const i=h.indexOf('DashboardGrid9d9b0199e31b');
  console.log('HIT len',h.length);
  console.log(h.slice(Math.max(0,i-50), i+1400).replace(/\\"/g,'"').slice(0,1400));
  console.log('---');
}
console.log('total hits:',hits.length);
await browser.close();
