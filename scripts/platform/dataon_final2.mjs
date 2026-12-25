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
const tabs=await page.evaluate(()=>[...document.querySelectorAll('li.ts-box-sizing')].map(e=>(e.innerText||'').trim()).filter(t=>/ProfIT/.test(t)));
console.log('PROFIT TABS:',JSON.stringify(tabs));
const clicked=await page.evaluate(()=>{
  const tabs=[...document.querySelectorAll('li.ts-box-sizing')];
  const tab=tabs.find(e=>(e.innerText||'').trim()==='ProfIT. Активация когорт');
  if(!tab) return false;
  tab.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true}));
  return true;
});
console.log('CLICKED:',clicked);
// scroll whole page to trigger lazy widgets, wait, scroll top
await page.evaluate(async()=>{const el=document.scrollingElement||document.documentElement;for(let y=0;y<=el.scrollHeight;y+=500){el.scrollTop=y;await new Promise(r=>setTimeout(r,150));}el.scrollTop=0;});
await new Promise(r=>setTimeout(r,15000));
let txt='';
for(let i=0;i<15;i++){
  txt=await page.evaluate(()=>{
    const el=document.getElementById('DashboardGrid9d9b0199e31b');
    const any=[...document.querySelectorAll('[id^=DashboardGrid],[id*="9d9b0199"]')].map(e=>e.id);
    return (el?(el.innerText||'').replace(/\s+/g,' '):'')+' ||IDS:'+any.join(',');
  });
  console.log('poll',i,txt.slice(0,200));
  if(/TEST|1:49|24\.12/.test(txt)) break;
  await new Promise(r=>setTimeout(r,3000));
}
const handle=await page.evaluateHandle(()=>document.getElementById('DashboardGrid9d9b0199e31b'));
const el=handle.asElement();
if(el){
  await el.scrollIntoView({block:'center'});
  await new Promise(r=>setTimeout(r,1500));
  await el.screenshot({path:outPng});
  console.log('SAVED',outPng);
} else {
  // fallback: full page screenshot
  await page.screenshot({path:outPng,fullPage:true});
  console.log('FELL BACK TO FULLPAGE',outPng);
}
await browser.close();
