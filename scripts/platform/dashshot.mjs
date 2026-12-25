import puppeteer from 'puppeteer';
import fs from 'fs';
const state = JSON.parse(fs.readFileSync('/tmp/bpmsoft-supervisor.state.json','utf8'));
const BASE='https://study-mirea389.cloudbpm.ru';
const OUT='/Users/daria/Code/Projects/BPMSoft/docs/pr13-dashboards/evidence/fix9-closeout-2026-12-25';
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
// click tab header LI containing exact dashboard caption
async function openTab(caption){
  return await page.evaluate((cap)=>{
    const lis=Array.from(document.querySelectorAll('li.ts-box-sizing'));
    const li=lis.find(e=>(e.innerText||'').trim()===cap);
    if(!li)return 'NOTFOUND';
    const target=li.querySelector('a,div,span')||li;
    target.dispatchEvent(new MouseEvent('click',{bubbles:true}));
    return 'clicked '+target.tagName;
  },caption);
}
console.log('open:',await openTab('ProfIT. Активация когорт'));
// wait until R-3 caption widget appears
try{await page.waitForFunction(()=>document.body.innerText.includes('R-3.'),{timeout:60000});}catch(e){console.log('wait R-3 timeout');}
await new Promise(r=>setTimeout(r,8000));
const vis=await page.evaluate(()=>{
  const t=document.body.innerText;
  return {hasR3:t.includes('R-3.'),hasR4:t.includes('R-4.'),hasMerge:t.includes('Объединённая'),
    snippet:t.match(/R-3\.[^\n]*/g)?.slice(0,6), merge:t.match(/Объединённая[^\n]*/g)?.slice(0,4)};
});
console.log(JSON.stringify(vis,null,1));
await page.screenshot({path:OUT+'/fix9-closeout-13-panels-cohorts.png'});
console.log('saved cohort dashboard shot');
await browser.close();
