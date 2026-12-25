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
await page.evaluate(()=>{
  const btns=Array.from(document.querySelectorAll('[data-item-marker="SettingsButton"]')).filter(e=>e.offsetWidth>0);
  const cand=btns.filter(b=>{const r=b.getBoundingClientRect();return r.y<200&&!b.closest('.ts-tabpanel-items');});
  const b=cand[0]||btns[0];
  if(b)b.dispatchEvent(new MouseEvent('click',{bubbles:true}));
});
await new Promise(r=>setTimeout(r,2000));
const r=await page.evaluate(()=>{
  const items=Array.from(document.querySelectorAll('.menu-item')).filter(e=>e.offsetWidth>0&&(e.innerText||'').trim()==='Настроить панели');
  if(!items.length)return 'noitem';
  items[0].dispatchEvent(new MouseEvent('click',{bubbles:true}));
  return 'clicked';
});
console.log('panels:',r);
await new Promise(r=>setTimeout(r,4000));
const dlg=await page.evaluate(()=>{
  // find modal/dialog content
  const mods=Array.from(document.querySelectorAll('[class*=modal],[class*=dialog],[class*=popup],[class*=Modal]')).filter(e=>e.offsetWidth>0);
  const txt=document.body.innerText;
  const hasStat=txt.includes('Статусы и выдача');
  return {modalCount:mods.length, hasStat, tail:txt.slice(-800)};
});
console.log(JSON.stringify(dlg,null,1));
await page.screenshot({path:'/tmp/dashpanels.png'});
await browser.close();
