import puppeteer from 'puppeteer';
import fs from 'fs';
const state = JSON.parse(fs.readFileSync('/tmp/bpmsoft-supervisor.state.json','utf8'));
const browser = await puppeteer.launch({headless:true,args:['--no-sandbox','--disable-blink-features=AutomationControlled'],defaultViewport:{width:1600,height:1000}});
const page = await browser.newPage();
page.setDefaultTimeout(150000);
await page.setCookie(...state.cookies);
await page.goto('https://study-mirea389.cloudbpm.ru/Nui/ViewModule.aspx#CardModuleV2/UserPageV2/edit/706b9c1c-e3a9-48d8-a572-602740588fec',{waitUntil:'domcontentloaded'});
await page.evaluate((e)=>{for(const {name,value} of e) localStorage.setItem(name,value)},state.origins[0].localStorage);
await page.reload({waitUntil:'domcontentloaded'});
await page.waitForFunction(()=>document.body.innerText.includes('Аутентификация'),{timeout:120000});
await new Promise(r=>setTimeout(r,6000));
// click Аутентификация tab
const tc = await page.evaluate(()=>{
  const tabs=[...document.querySelectorAll('li.ts-tabpanel-item, [class*=tabpanel] li, .ts-tabpanel-items > *')];
  const t=tabs.find(e=>(e.innerText||'').trim()==='Аутентификация');
  if(!t) return {found:false, tabs:tabs.map(x=>(x.innerText||'').trim().slice(0,40))};
  t.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true}));
  return {found:true};
});
console.log('TAB:',JSON.stringify(tc));
await new Promise(r=>setTimeout(r,6000));
const info = await page.evaluate(()=>{
  const inputs=[...document.querySelectorAll('input')].filter(i=>i.offsetWidth>0).map(i=>({id:i.id,type:i.type,vis:true}));
  const btns=[...document.querySelectorAll('button, [class*=btn], a, span')].filter(b=>b.offsetWidth>0).map(b=>({tag:b.tagName,text:(b.innerText||'').trim().slice(0,50),id:b.id,cls:(b.className||'').toString().slice(0,70)})).filter(b=>/парол|сохран|отмен|сброс/i.test(b.text+b.id+b.cls));
  const labels=[...document.querySelectorAll('label, [class*=caption], [class*=label]')].filter(l=>l.offsetWidth>0&&(l.innerText||'').trim()).map(l=>({text:(l.innerText||'').trim().slice(0,50),for:l.htmlFor||'',cls:(l.className||'').toString().slice(0,60)})).filter(l=>/парол|аутентиф|имя пол/i.test(l.text));
  return {inputs,btns:btns.slice(0,25),labels:labels.slice(0,25), text:(document.body.innerText||'').replace(/\s+/g,' ').slice(0,1500)};
});
console.log(JSON.stringify(info,null,1));
await page.screenshot({path:'/tmp/bpmsoft-owner-auth.png'});
await browser.close();
