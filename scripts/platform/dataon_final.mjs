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
// wait until the data-on widget has row content (poll up to 40s)
let txt='';
for(let i=0;i<20;i++){
  await new Promise(r=>setTimeout(r,3000));
  txt=await page.evaluate(()=>{
    const el=document.getElementById('DashboardGrid9d9b0199e31b');
    return el?(el.innerText||'').replace(/\s+/g,' '):'';
  });
  if(/TEST|2026|1:49|24\.12/.test(txt)) break;
}
console.log('WIDGET TEXT:',txt.slice(0,400));
const handle=await page.evaluateHandle(()=>document.getElementById('DashboardGrid9d9b0199e31b'));
const el=handle.asElement();
if(el){
  await el.scrollIntoView({block:'center'});
  await new Promise(r=>setTimeout(r,1500));
  await el.screenshot({path:outPng});
  console.log('SAVED',outPng);
} else console.log('WIDGET NOT FOUND');
await browser.close();
