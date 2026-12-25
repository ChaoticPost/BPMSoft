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
await new Promise(r=>setTimeout(r,10000));
// dump header/toolbar area HTML near dashboard title
const html = await page.evaluate(()=>{
  // find element containing exact dashboard title in tabpanel header area
  const all=[...document.querySelectorAll('*')];
  const title=all.find(e=>e.children.length===0&&(e.innerText||'').trim()==='ProfIT. Контроль данных');
  if(!title) return 'title not found';
  let p=title; for(let i=0;i<6;i++){ if(p.parentElement) p=p.parentElement; }
  return p.outerHTML.slice(0,8000);
});
console.log(html);
// also list elements with class containing 'dashboard' header/toolbar
const bars = await page.evaluate(()=>{
  return [...document.querySelectorAll('[class*=dashboard-header],[class*=dash-header],[class*=toolbar],[class*=actions],[class*=panel-header],[class*=card-header]')].filter(e=>e.offsetWidth>0).map(e=>({cls:(e.className||'').toString().slice(0,100),text:(e.innerText||'').trim().slice(0,100),html:e.outerHTML.slice(0,400)})).slice(0,15);
});
console.log('BARS:',JSON.stringify(bars,null,1));
await browser.close();
