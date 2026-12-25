import puppeteer from 'puppeteer';
import fs from 'fs';
const state = JSON.parse(fs.readFileSync('/tmp/bpmsoft-supervisor.state.json','utf8'));
const BASE='https://study-mirea389.cloudbpm.ru';
const browser=await puppeteer.launch({headless:true,args:['--no-sandbox','--disable-blink-features=AutomationControlled','--window-size=1600,1400'],defaultViewport:{width:1600,height:1400}});
const page=await browser.newPage(); page.setDefaultTimeout(120000);
await page.setCookie(...state.cookies);
await page.goto(BASE+'/Nui/ViewModule.aspx',{waitUntil:'domcontentloaded'});
await page.evaluate((e)=>{for(const {name,value} of e)localStorage.setItem(name,value)},state.origins[0].localStorage);
await page.reload({waitUntil:'domcontentloaded'});
await page.waitForFunction(()=>document.body.innerText.length>200,{timeout:120000});
await new Promise(r=>setTimeout(r,5000));
await page.evaluate(()=>{location.hash='#DashboardsModule'});
await page.waitForFunction(()=>document.body.innerText.includes('ProfIT.'),{timeout:120000});
await new Promise(r=>setTimeout(r,10000));
// find the strip-level SettingsButton: the one whose ancestor contains ts-tabpanel
const btnInfo=await page.evaluate(()=>{
  const btns=Array.from(document.querySelectorAll('[data-item-marker="SettingsButton"]')).filter(e=>e.offsetWidth>0);
  return btns.map(b=>{const r=b.getBoundingClientRect();return {x:Math.round(r.x),y:Math.round(r.y),inTab:!!b.closest('.ts-tabpanel-items,.ts-tabpanel')};});
});
console.log('settings btns:',JSON.stringify(btnInfo));
// click the one NOT in tabpanel (page-level), at top area
const clicked=await page.evaluate(()=>{
  const btns=Array.from(document.querySelectorAll('[data-item-marker="SettingsButton"]')).filter(e=>e.offsetWidth>0);
  const cand=btns.filter(b=>{const r=b.getBoundingClientRect();return r.y<200&&!b.closest('.ts-tabpanel-items');});
  const b=cand[0]||btns[0];
  if(!b)return 'none';
  b.dispatchEvent(new MouseEvent('click',{bubbles:true}));
  return 'clicked@'+Math.round(b.getBoundingClientRect().y);
});
console.log('click:',clicked);
await new Promise(r=>setTimeout(r,2500));
const items=await page.evaluate(()=>{
  return Array.from(document.querySelectorAll('.menu-item,[class*=context-menu] *,[class*=ContextMenu] *')).filter(e=>e.offsetWidth>0&&(e.innerText||'').trim()).map(e=>e.tagName+'.'+(e.className||'').toString().slice(0,40)+'::'+(e.innerText||'').trim().slice(0,50)).slice(0,20);
});
console.log('menu:',JSON.stringify(items,null,1));
await page.screenshot({path:'/tmp/dashadd2.png'});
await browser.close();
