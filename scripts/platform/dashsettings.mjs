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
const menu=await page.evaluate(()=>{
  const items=Array.from(document.querySelectorAll('.t-btn-menuWrap *, [class*=menu] li, [class*=popup] *, [class*=dropdown] *')).filter(e=>e.offsetWidth>0&&(e.innerText||'').trim());
  const seen=new Set();const out=[];
  for(const e of items){const t=(e.innerText||'').trim();if(t.length<80&&!seen.has(t)){seen.add(t);out.push({cls:(e.className||'').toString().slice(0,50),txt:t});}}
  return out.slice(0,40);
});
console.log(JSON.stringify(menu,null,1));
await page.screenshot({path:'/tmp/dashsettings.png'});
await browser.close();
