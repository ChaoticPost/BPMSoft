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
await page.evaluate(()=>{location.hash='#SectionModuleV2/ChuPromoCodeeebe27d8Section'});
await page.waitForFunction(()=>document.body.innerText.includes('Статусы и выдача'),{timeout:120000});
await new Promise(r=>setTimeout(r,12000));
// find dashboard title element and inspect surroundings for edit controls
const info = await page.evaluate(()=>{
  const all=[...document.querySelectorAll('*')];
  const t=all.find(e=>e.children.length===0&&(e.innerText||'').trim()==='ProfIT. Статусы и выдача');
  if(!t) return 'title not found';
  let p=t; for(let i=0;i<5;i++){ if(p.parentElement) p=p.parentElement; }
  // collect buttons/markers within this container
  const ctrls=[...p.querySelectorAll('[data-item-marker],button,a,[class*=edit],[class*=btn]')].map(e=>({tag:e.tagName,text:(e.innerText||'').trim().slice(0,40),marker:e.getAttribute('data-item-marker')||'',cls:(e.className||'').toString().slice(0,70),title:e.title||''})).slice(0,40);
  return {containerCls:(p.className||'').toString().slice(0,100), ctrls, html:p.outerHTML.slice(0,3000)};
});
console.log(JSON.stringify(info,null,1).slice(0,7000));
await page.screenshot({path:'/tmp/bpmsoft-sect-dash.png'});
await browser.close();
