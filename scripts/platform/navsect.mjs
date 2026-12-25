// Click a left-nav menu item by text, then dump dashboard containers.
// usage: node navsect.mjs <state> <menuText> <shotPrefix>
import puppeteer from 'puppeteer';
import fs from 'fs';
const [, , stateFile, menuText, shotPrefix] = process.argv;
const BASE='https://study-mirea389.cloudbpm.ru';
const state=JSON.parse(fs.readFileSync(stateFile,'utf8'));
const browser=await puppeteer.launch({headless:true,args:['--no-sandbox','--disable-blink-features=AutomationControlled'],defaultViewport:{width:1600,height:1000}});
const page=await browser.newPage(); page.setDefaultTimeout(150000);
await page.setCookie(...state.cookies);
await page.goto(BASE+'/Nui/ViewModule.aspx',{waitUntil:'domcontentloaded'});
await page.evaluate((e)=>{for(const {name,value} of e) localStorage.setItem(name,value)},state.origins[0].localStorage);
await page.reload({waitUntil:'domcontentloaded'});
await page.waitForFunction(()=>document.body.innerText.length>200,{timeout:150000});
await new Promise(r=>setTimeout(r,5000));
// find nav item
const nav=await page.evaluate((txt)=>{
  const items=[...document.querySelectorAll('.nav-menu__item, .nav-menu__item-title, [class*=nav-menu] *')];
  const el=items.find(e=>e.offsetWidth>0&&(e.innerText||'').trim()===txt);
  if(!el) return {found:false, sample:items.filter(e=>e.offsetWidth>0&&(e.innerText||'').trim()).map(e=>(e.innerText||'').trim()).slice(0,60)};
  const target=el.closest('.nav-menu__item')||el;
  target.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true}));
  return {found:true,cls:(target.className||'').toString().slice(0,80)};
},menuText);
console.log('NAV:',JSON.stringify(nav).slice(0,1500));
await new Promise(r=>setTimeout(r,18000));
await page.evaluate(async()=>{const el=document.scrollingElement||document.documentElement;for(let y=0;y<=el.scrollHeight;y+=600){el.scrollTop=y;await new Promise(r=>setTimeout(r,200));}el.scrollTop=0;});
await new Promise(r=>setTimeout(r,8000));
const info=await page.evaluate(()=>{
  const dc=[...document.querySelectorAll('[class*=dashboard-container],[id$=Container]')].filter(e=>/dashboard/i.test(e.className||''));
  const txt=(document.body.innerText||'').replace(/\s+/g,' ');
  return {dashContainers:dc.map(e=>({id:e.id,cls:(e.className||'').toString().slice(0,80)})),
          hasCohort:/Активация когорт|Данные на|R-3\./.test(txt), url:location.hash,
          snippet:txt.slice(txt.indexOf('Статистика'),txt.indexOf('Статистика')+800)};
});
console.log(JSON.stringify(info,null,1));
await page.screenshot({path:shotPrefix+'.png'});
await page.screenshot({path:shotPrefix+'-full.png',fullPage:true});
await browser.close();
