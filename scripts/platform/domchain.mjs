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
// kontrol is default tab? click it to be sure
await page.evaluate(()=>{
  const tabs=[...document.querySelectorAll('li.ts-box-sizing')];
  const tab=tabs.find(e=>(e.innerText||'').trim()==='ProfIT. Контроль данных');
  if(tab) tab.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true}));
});
await new Promise(r=>setTimeout(r,12000));
const chain=await page.evaluate(()=>{
  const w=document.getElementById('chart-wrapper-Chart_DashboardsModule_DashboardModulePR13AllStatusesChartModule');
  if(!w) return 'no wrapper';
  const out=[]; let el=w;
  for(let i=0;i<10&&el;i++){
    const r=el.getBoundingClientRect();
    out.push({i,tag:el.tagName,id:el.id||'',cls:(el.className||'').toString().slice(0,90),h:Math.round(r.height),w:Math.round(r.width),txt:(el.innerText||'').trim().slice(0,60)});
    el=el.parentElement;
  }
  return out;
});
console.log(JSON.stringify(chain,null,1));
await browser.close();
