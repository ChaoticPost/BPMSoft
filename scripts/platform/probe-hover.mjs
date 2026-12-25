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
await new Promise(r=>setTimeout(r,8000));
// activate Контроль данных
await page.evaluate(()=>{
  const tabs=[...document.querySelectorAll('li.ts-box-sizing')];
  const t=tabs.find(e=>(e.innerText||'').trim()==='ProfIT. Контроль данных');
  if(t) t.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true}));
});
await new Promise(r=>setTimeout(r,8000));
// hover over active tab and dashboard header area
const tabBox = await page.evaluate(()=>{
  const tabs=[...document.querySelectorAll('li.ts-box-sizing')];
  const t=tabs.find(e=>(e.innerText||'').trim()==='ProfIT. Контроль данных');
  if(!t) return null; const r=t.getBoundingClientRect(); return {x:r.x+r.width/2,y:r.y+r.height/2};
});
if(tabBox){ await page.mouse.move(tabBox.x,tabBox.y); await new Promise(r=>setTimeout(r,1500)); }
await page.screenshot({path:'/tmp/bpmsoft-hover-tab.png'});
// right-click the tab for context menu
if(tabBox){ await page.mouse.click(tabBox.x,tabBox.y,{button:'right'}); await new Promise(r=>setTimeout(r,2000)); }
await page.screenshot({path:'/tmp/bpmsoft-ctx-tab.png'});
const ctx = await page.evaluate(()=>{
  const items=[...document.querySelectorAll('[class*=context],[class*=menu] li,[class*=popup] *,[role=menuitem],[role=menu] *')].filter(e=>e.offsetWidth>0&&(e.innerText||'').trim()).map(e=>({tag:e.tagName,text:(e.innerText||'').trim().slice(0,60),cls:(e.className||'').toString().slice(0,70)}));
  return items.slice(0,30);
});
console.log('CTX:',JSON.stringify(ctx,null,1));
// also dump any element with 'dashboard' in data-item-marker
const marks = await page.evaluate(()=>[...document.querySelectorAll('[data-item-marker]')].map(e=>e.getAttribute('data-item-marker')).filter(m=>/dash|Dash|edit|Edit|manage/i.test(m)).slice(0,50));
console.log('MARKS:',JSON.stringify(marks));
await browser.close();
