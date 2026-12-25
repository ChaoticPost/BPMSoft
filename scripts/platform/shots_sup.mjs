import puppeteer from 'puppeteer';
import fs from 'fs';
const state = JSON.parse(fs.readFileSync('/tmp/bpmsoft-supervisor.state.json','utf8'));
const BASE='https://study-mirea389.cloudbpm.ru';
const OUT='/Users/daria/Code/Projects/BPMSoft/docs/pr13-dashboards/evidence/fix9-closeout-2026-12-25';
const browser=await puppeteer.launch({headless:true,args:['--no-sandbox','--disable-blink-features=AutomationControlled','--window-size=1600,1400'],defaultViewport:{width:1600,height:1400}});
const page=await browser.newPage(); page.setDefaultTimeout(120000);
await page.setCookie(...state.cookies);
await page.goto(BASE+'/Nui/ViewModule.aspx',{waitUntil:'domcontentloaded'});
await page.evaluate((e)=>{for(const {name,value} of e)localStorage.setItem(name,value)},state.origins[0].localStorage);
await page.reload({waitUntil:'domcontentloaded'});
await page.waitForFunction(()=>document.body.innerText.length>200,{timeout:120000});
await new Promise(r=>setTimeout(r,5000));

async function scrollTabsAndClick(caption){
  await page.evaluate(()=>{location.hash='#DashboardsModule'});
  await page.waitForFunction(()=>document.body.innerText.includes('ProfIT')||document.body.innerText.includes('Дашборд'),{timeout:120000});
  await new Promise(r=>setTimeout(r,9000));
  // scroll strip fully right to render all tabs
  await page.evaluate(async()=>{
    const c=document.querySelector('.ts-tabpanel-items');
    if(c){for(let i=0;i<14;i++){c.scrollLeft=c.scrollWidth;await new Promise(r=>setTimeout(r,250));}}
  });
  await new Promise(r=>setTimeout(r,1500));
  return await page.evaluate((cap)=>{
    const lis=Array.from(document.querySelectorAll('li.ts-box-sizing'));
    const li=lis.find(e=>(e.innerText||'').trim()===cap);
    if(!li)return 'NOTFOUND:'+lis.map(e=>(e.innerText||'').trim().slice(0,30)).join('|');
    (li.querySelector('a,div,span')||li).dispatchEvent(new MouseEvent('click',{bubbles:true}));
    return 'clicked';
  },caption);
}
async function scrollDashToBottom(){
  for(let i=0;i<12;i++){
    await page.evaluate(()=>{document.querySelectorAll('*').forEach(e=>{if(e.scrollHeight>e.clientHeight+50&&e.clientHeight>100)e.scrollTop=e.scrollHeight;});window.scrollTo(0,document.body.scrollHeight);});
    await new Promise(r=>setTimeout(r,600));
  }
  await new Promise(r=>setTimeout(r,4000));
}

// --- 01 aggregate rows: cohort section grid ---
await page.evaluate(()=>{location.hash='#SectionModuleV2/ChuPromoCohortStat7386c037Section'});
await new Promise(r=>setTimeout(r,16000));
await page.screenshot({path:OUT+'/fix9-closeout-01-aggregate-rows.png'});
console.log('01 done');

// --- 02+03 cohort dashboard ---
console.log('cohort tab:',await scrollTabsAndClick('ProfIT. Активация когорт'));
try{await page.waitForFunction(()=>document.body.innerText.includes('R-3.'),{timeout:60000});}catch(e){console.log('r3 wait timeout')}
await new Promise(r=>setTimeout(r,5000));
await page.screenshot({path:OUT+'/fix9-closeout-02-r34-widgets.png'});
console.log('02 done');
await scrollDashToBottom();
await page.screenshot({path:OUT+'/fix9-closeout-03-weighted-control.png'});
console.log('03 done');
await page.screenshot({path:OUT+'/fix9-closeout-13-panels-cohorts.png'});
console.log('13 done');

// --- 12 statuses dashboard ---
console.log('status tab:',await scrollTabsAndClick('ProfIT. Статусы и выдача'));
await new Promise(r=>setTimeout(r,12000));
await scrollDashToBottom();
await page.screenshot({path:OUT+'/fix9-closeout-12-panels-statuses.png'});
console.log('12 done');
await browser.close();
