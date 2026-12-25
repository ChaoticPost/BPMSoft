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
// activate cohort tab
await page.evaluate(()=>{
  const lis=Array.from(document.querySelectorAll('li.ts-box-sizing'));
  const li=lis.find(e=>(e.innerText||'').trim()==='ProfIT. Активация когорт');
  if(li)(li.querySelector('a,div,span')||li).dispatchEvent(new MouseEvent('click',{bubbles:true}));
});
try{await page.waitForFunction(()=>document.body.innerText.includes('R-3.'),{timeout:60000});}catch(e){}
await new Promise(r=>setTimeout(r,6000));
// click first widget's SettingsButton (menu)
const r=await page.evaluate(()=>{
  const btns=Array.from(document.querySelectorAll('[data-item-marker="SettingsButton"]')).filter(e=>e.offsetWidth>0);
  // find the one inside a widget header near R-3 caption
  const target=btns.find(b=>{let p=b;for(let i=0;i<6&&p;i++){if((p.innerText||'').includes('R-3. Доля'))return true;p=p.parentElement;}return false;})||btns[0];
  if(!target)return 'nobtn';
  target.dispatchEvent(new MouseEvent('click',{bubbles:true}));
  return 'clicked';
});
console.log('menu click:',r);
await new Promise(r=>setTimeout(r,2500));
const menu=await page.evaluate(()=>{
  const items=Array.from(document.querySelectorAll('.t-btn-menuWrap .t-btn-menu *, [class*=popup] *, [class*=menu] li, [class*=dropdown] *')).filter(e=>e.offsetWidth>0&&(e.innerText||'').trim());
  const seen=new Set();const out=[];
  for(const e of items){const t=(e.innerText||'').trim();if(t.length<80&&!seen.has(t)){seen.add(t);out.push(t);}}
  return out.slice(0,30);
});
console.log('menu items:',JSON.stringify(menu));
await page.screenshot({path:'/tmp/widgetmenu.png'});
await browser.close();
