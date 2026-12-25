import puppeteer from 'puppeteer';
import fs from 'fs';
const [, , stateFile ] = process.argv;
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
// scroll to bottom slowly to trigger all lazy widgets
await page.evaluate(async()=>{const el=document.scrollingElement||document.documentElement;for(let y=0;y<=el.scrollHeight;y+=400){el.scrollTop=y;await new Promise(r=>setTimeout(r,200));}});
await new Promise(r=>setTimeout(r,8000));
const res=await page.evaluate(()=>{
  const ids=['DashboardGrid9d9b0199e31b','PR13SameGrid','PR13NextGrid'];
  const out={};
  for(const id of ids){
    const el=document.getElementById(id);
    if(!el){out[id]='ABSENT';continue;}
    out[id]=(el.innerText||'').replace(/\s+/g,' ').slice(0,350);
  }
  // also find any element containing '2026-10 TEST'
  const all=[...document.querySelectorAll('*')].filter(e=>e.children.length<4&&/2026-10 TEST/.test(e.innerText||'')).slice(0,5).map(e=>({cls:(e.className||'').toString().slice(0,60),txt:(e.innerText||'').slice(0,80)}));
  out.testElems=all;
  return out;
});
console.log(JSON.stringify(res,null,1));
await page.screenshot({path:'/tmp/p13-kogorty-scrolled.png',fullPage:true});
await browser.close();
