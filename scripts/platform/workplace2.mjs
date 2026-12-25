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
// find clickable element for Статистика когорт - get its outerHTML path
const info=await page.evaluate(()=>{
  const els=Array.from(document.querySelectorAll('a,li,span,div,button'));
  const el=els.find(e=>e.offsetWidth>0&&(e.innerText||'').trim()==='Статистика когорт'&&e.children.length<4);
  if(!el)return {found:false};
  let p=el,chain=[];
  for(let i=0;i<5&&p;i++){chain.push(p.tagName+'.'+(p.className||'').toString().slice(0,40)+'#'+(p.id||''));p=p.parentElement;}
  return {found:true,chain,html:el.outerHTML.slice(0,300)};
});
console.log(JSON.stringify(info,null,1));
await browser.close();
