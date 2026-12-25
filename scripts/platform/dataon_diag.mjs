import puppeteer from 'puppeteer';
import fs from 'fs';
const [, , stateFile] = process.argv;
const BASE='https://study-mirea389.cloudbpm.ru';
const state=JSON.parse(fs.readFileSync(stateFile,'utf8'));
const browser=await puppeteer.launch({headless:true,args:['--no-sandbox','--disable-blink-features=AutomationControlled'],defaultViewport:{width:1600,height:1000}});
const page=await browser.newPage(); page.setDefaultTimeout(150000);
const net=[]; const errs=[];
page.on('response',async r=>{const u=r.url(); if(u.includes('SelectQuery')||u.includes('DataService')||u.includes('CohortStat')) net.push(r.status()+' '+u.slice(-80));});
page.on('console',m=>{if(m.type()==='error') errs.push(m.text().slice(0,200));});
page.on('pageerror',e=>errs.push('PAGEERR '+String(e).slice(0,200)));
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
await new Promise(r=>setTimeout(r,15000));
await page.evaluate(async()=>{const el=document.scrollingElement||document.documentElement;for(let y=0;y<=el.scrollHeight;y+=400){el.scrollTop=y;await new Promise(r=>setTimeout(r,100));}});
await new Promise(r=>setTimeout(r,10000));
const out=await page.evaluate(()=>{
  const res={};
  for(const id of ['DashboardGrid9d9b0199e31b','PR13SameGrid']){
    const w=document.getElementById(id)||[...document.querySelectorAll('[id*=SameGrid],[id*=9d9b0199]')].find(e=>e.id.includes(id));
    if(!w){res[id]='ABSENT';continue;}
    res[id]={txt:(w.innerText||'').replace(/\s+/g,' ').slice(0,300), htmlLen:w.innerHTML.length,
      outer:w.outerHTML.slice(0,600)};
  }
  return res;
});
console.log(JSON.stringify(out,null,1));
console.log('NET:',JSON.stringify(net.slice(-15),null,0));
console.log('ERRS:',JSON.stringify(errs.slice(0,10),null,0));
await browser.close();
