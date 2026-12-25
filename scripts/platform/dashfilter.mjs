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
await new Promise(r=>setTimeout(r,8000));
await page.evaluate(()=>{
  const lis=Array.from(document.querySelectorAll('li.ts-box-sizing'));
  const li=lis.find(e=>(e.innerText||'').trim()==='ProfIT. Активация когорт');
  if(li)(li.querySelector('a,div,span')||li).dispatchEvent(new MouseEvent('click',{bubbles:true}));
});
try{await page.waitForFunction(()=>document.body.innerText.includes('R-3.'),{timeout:60000});}catch(e){}
await new Promise(r=>setTimeout(r,5000));
// dump all clickable elements in the dashboard content area (not nav/tabs)
const els=await page.evaluate(()=>{
  const out=[];
  const dash=document.querySelector('.center-panel-content')||document.body;
  dash.querySelectorAll('button,[role=button],.t-btn-wrapper,[class*=filter],[class*=Filter],[data-item-marker],a').forEach(e=>{
    if(e.offsetWidth>0){
      const t=((e.innerText||'').trim()+'|'+(e.getAttribute('data-item-marker')||'')+'|'+(e.getAttribute('aria-label')||'')+'|'+(e.className||'').toString().slice(0,50)).slice(0,110);
      if(t.replace(/[|\s]/g,''))out.push(e.tagName+' :: '+t);
    }
  });
  return [...new Set(out)].slice(0,80);
});
console.log(els.join('\n'));
await browser.close();
