import puppeteer from 'puppeteer';
import fs from 'fs';
const state = JSON.parse(fs.readFileSync('/tmp/bpmsoft-supervisor.state.json','utf8'));
const BASE='https://study-mirea389.cloudbpm.ru';
const OUT='/Users/daria/Code/Projects/BPMSoft/docs/pr13-dashboards/evidence/fix9-closeout-2026-12-25';
const browser=await puppeteer.launch({headless:true,args:['--no-sandbox','--disable-blink-features=AutomationControlled','--window-size=1600,1400'],defaultViewport:{width:1600,height:1400}});
const page=await browser.newPage(); page.setDefaultTimeout(120000);
const captured=[];
page.on('request',req=>{
  try{const pd=req.postData(); if(pd&&(pd.includes('CohortMerge')||pd.includes('CohortStat'))) captured.push({dir:'req',url:req.url().slice(0,140),body:pd.slice(0,30000)});}catch(e){}
});
page.on('response',async res=>{
  try{
    const u=res.url();
    if(u.includes('SelectQuery')||u.includes('DataService')){
      const txt=await res.text();
      if(txt.includes('Cohort')) captured.push({dir:'resp',status:res.status(),body:txt.slice(0,30000)});
    }
  }catch(e){}
});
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
for(let i=0;i<10;i++){
  await page.evaluate(()=>{document.querySelectorAll('*').forEach(e=>{if(e.scrollHeight>e.clientHeight+50&&e.clientHeight>100)e.scrollTop=e.scrollHeight;});window.scrollTo(0,document.body.scrollHeight);});
  await new Promise(r=>setTimeout(r,700));
}
await new Promise(r=>setTimeout(r,6000));
fs.writeFileSync(OUT+'/dash_cohort_netlog2.json',JSON.stringify(captured,null,1));
console.log('captured',captured.length);
for(const c of captured){
  const tag=c.dir==='req'?'REQ':'RESP'+c.status;
  const m=c.body.includes('CohortMerge')?'MERGE':(c.body.includes('CohortStat')?'STAT':'?');
  console.log(tag,m,'len',c.body.length,'|',c.body.slice(0,120).replace(/\n/g,' '));
}
await browser.close();
