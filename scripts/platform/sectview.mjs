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
await page.evaluate(()=>{location.hash='#SectionModuleV2/ChuPromoCohortStat7386c037Section'});
await new Promise(r=>setTimeout(r,20000));
// dump header area and any view-switcher controls
const info=await page.evaluate(()=>{
  const header=document.querySelector('#CardModuleV2-topContainer, .section-header, [class*=section] header, .t-column');
  const btns=Array.from(document.querySelectorAll('button, [class*=button], li.ts-box-sizing, [role=tab], [class*=tab]')).filter(e=>e.offsetWidth>0).map(e=>(e.innerText||e.title||e.className||'').toString().slice(0,80)).filter(Boolean);
  const views=Array.from(document.querySelectorAll('[class*=view], [class*=View], [class*=dashboard], [class*=Dashboard]')).filter(e=>e.offsetWidth>0&&e.offsetHeight<200).map(e=>e.className.toString().slice(0,80)+'::'+(e.innerText||'').slice(0,60).replace(/\n/g,'/'));
  return {btns:btns.slice(0,60), views:views.slice(0,40),
          headerTxt:(document.body.innerText.match(/Статистика когорт[\s\S]{0,300}/)||[''])[0].slice(0,300)};
});
console.log(JSON.stringify(info,null,1).slice(0,5000));
await page.screenshot({path:'/tmp/sectview.png'});
await browser.close();
