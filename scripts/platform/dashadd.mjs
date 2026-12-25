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
// click page-level SettingsButton (the one near SearchDashboardButton, top-right of strip)
await page.evaluate(()=>{
  const btns=Array.from(document.querySelectorAll('[data-item-marker="SettingsButton"]')).filter(e=>e.offsetWidth>0);
  // pick the one closest to top (smallest y)
  btns.sort((a,b)=>a.getBoundingClientRect().top-b.getBoundingClientRect().top);
  if(btns[0])btns[0].dispatchEvent(new MouseEvent('click',{bubbles:true}));
});
await new Promise(r=>setTimeout(r,2500));
// find Добавить menu item and click
const r=await page.evaluate(()=>{
  const items=Array.from(document.querySelectorAll('*')).filter(e=>e.offsetWidth>0&&(e.innerText||'').trim()==='Добавить'&&e.children.length<4);
  if(!items.length)return 'noitem';
  const it=items[items.length-1];
  it.dispatchEvent(new MouseEvent('click',{bubbles:true}));
  return 'clicked '+it.tagName;
});
console.log('add click:',r);
await new Promise(r=>setTimeout(r,4000));
const dlg=await page.evaluate(()=>{
  const t=document.body.innerText;
  const idx=t.indexOf('Добавить');
  return {snippet:t.slice(Math.max(0,idx-100),idx+500), hasStat:t.includes('Статусы и выдача')};
});
console.log(JSON.stringify(dlg,null,1));
await page.screenshot({path:'/tmp/dashadd.png'});
await browser.close();
