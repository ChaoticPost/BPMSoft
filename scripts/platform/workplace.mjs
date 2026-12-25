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
await page.evaluate(()=>{document.querySelector('[data-item-marker="SettingsButton"]')?.dispatchEvent(new MouseEvent('click',{bubbles:true}))});
await new Promise(r=>setTimeout(r,2500));
// find and click Статистика когорт menu item
const clicked=await page.evaluate(()=>{
  const els=Array.from(document.querySelectorAll('a,li,span,div'));
  const el=els.find(e=>e.offsetWidth>0&&(e.innerText||'').trim()==='Статистика когорт');
  if(!el)return 'NOTFOUND';
  el.dispatchEvent(new MouseEvent('click',{bubbles:true}));
  return 'clicked '+el.tagName+' '+el.className.toString().slice(0,60);
});
console.log('click:',clicked);
await new Promise(r=>setTimeout(r,8000));
console.log('hash:',await page.evaluate(()=>location.hash));
console.log('tabs:',await page.evaluate(()=>Array.from(document.querySelectorAll('[tabid]')).map(e=>e.getAttribute('tabid'))));
const vis=await page.evaluate(()=>{
  const tabs=Array.from(document.querySelectorAll('[tabid]')).filter(e=>e.offsetWidth>0);
  const active=document.querySelector('.ts-tabpanel [class*=active], .ts-tabpanel-tab-active, [class*=tab-active]');
  return {tabCount:tabs.length, activeText:active?(active.innerText||'').slice(0,80):'none', bodyText:document.body.innerText.slice(0,400)};
});
console.log(JSON.stringify(vis,null,1));
await page.screenshot({path:'/tmp/workplace.png'});
await browser.close();
