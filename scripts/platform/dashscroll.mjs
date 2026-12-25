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
// scroll ALL scrollable containers to bottom repeatedly to trigger lazy render
for(let i=0;i<10;i++){
  await page.evaluate(()=>{
    document.querySelectorAll('*').forEach(e=>{if(e.scrollHeight>e.clientHeight+50&&e.clientHeight>100)e.scrollTop=e.scrollHeight;});
    window.scrollTo(0,document.body.scrollHeight);
  });
  await new Promise(r=>setTimeout(r,800));
}
await new Promise(r=>setTimeout(r,5000));
const vis=await page.evaluate(()=>{
  const t=document.body.innerText;
  const caps=[];
  document.querySelectorAll('[class*=caption],[class*=widget-title],[class*=dashboard-item]').forEach(e=>{
    const x=(e.innerText||'').trim(); if(x&&x.length<130&&e.offsetWidth>0)caps.push(x);
  });
  return {hasMerge:t.includes('Объединённая'),hasR3:t.includes('R-3.'),hasR4:t.includes('R-4.'),
    mergeLines:(t.match(/[^\n]*Объединённая[^\n]*/g)||[]).slice(0,8),
    caps:[...new Set(caps)].slice(0,60),scrollH:document.body.scrollHeight};
});
console.log(JSON.stringify(vis,null,1));
await page.screenshot({path:'/tmp/cohortdash_full.png',fullPage:true});
await browser.close();
