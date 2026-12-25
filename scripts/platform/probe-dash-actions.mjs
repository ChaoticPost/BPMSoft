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
// activate Контроль данных tab (has the chart to rename)
await page.evaluate(()=>{
  const tabs=[...document.querySelectorAll('li.ts-box-sizing')];
  const t=tabs.find(e=>(e.innerText||'').trim()==='ProfIT. Контроль данных');
  if(t) t.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true}));
});
await new Promise(r=>setTimeout(r,10000));
// dump ALL visible clickable/action elements in main content area
const info = await page.evaluate(()=>{
  const out=[];
  const main=document.querySelector('[class*=dashboard],[class*=Dashboards],[class*=section-content],[class*=work-area]')||document.body;
  for(const e of document.querySelectorAll('button,a,[role=button],[class*=btn],[class*=action],[class*=menu-item],span[t],div[t]')){
    const t=((e.innerText||'').trim()+' '+(e.title||'')+' '+(e.getAttribute('data-item-marker')||'')).slice(0,80);
    if(e.offsetWidth>0 && t.trim() && /измен|редакт|edit|настр|добав|созд|delete|save|экспорт|импорт|фильтр|dashboard|widget|chart/i.test(t)){
      out.push({tag:e.tagName,text:(e.innerText||'').trim().slice(0,50),title:e.title||'',marker:e.getAttribute('data-item-marker')||'',cls:(e.className||'').toString().slice(0,80)});
    }
    if(out.length>80)break;
  }
  return out;
});
console.log(JSON.stringify(info,null,1));
await page.screenshot({path:'/tmp/bpmsoft-dash-actions.png'});
await browser.close();
