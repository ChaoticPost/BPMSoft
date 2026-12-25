import puppeteer from 'puppeteer';
import fs from 'fs';
import {boot,BASE,SECTION_HASH} from './filterkit.mjs';
const state=JSON.parse(fs.readFileSync('/tmp/bpmsoft-supervisor.state.json','utf8'));
const browser=await puppeteer.launch({headless:true,args:['--no-sandbox','--disable-blink-features=AutomationControlled','--window-size=1600,1000'],defaultViewport:{width:1600,height:1000}});
const page=await browser.newPage(); page.setDefaultTimeout(120000);
const gridReqs=[];
page.on('request',req=>{const pd=req.postData()||'';if(pd.includes('"rootSchemaName":"ChuPromoCohortStat"')&&!pd.includes('EntryPointsCount'))gridReqs.push(pd.slice(0,300));});
await boot(page,state);
await page.goto(BASE+'/Nui/ViewModule.aspx'+SECTION_HASH,{waitUntil:'domcontentloaded'});
await new Promise(r=>setTimeout(r,20000));
// check which view buttons exist and their state
const views=await page.evaluate(()=>{
  const out={};
  ['GridDataView','AnalyticsDataView'].forEach(v=>{
    const b=document.getElementById('view-button-'+v+'-wrapperEl');
    out[v]=b?{exists:true,cls:b.className,visible:!!b.offsetWidth}:null;
  });
  return out;
});
console.log('views:',JSON.stringify(views));
// click GridDataView explicitly
await page.evaluate(()=>{const b=document.getElementById('view-button-GridDataView-wrapperEl');if(b)b.dispatchEvent(new MouseEvent('click',{bubbles:true}));});
await new Promise(r=>setTimeout(r,15000));
console.log('gridReqs after click:',gridReqs.length);
gridReqs.forEach(r=>console.log(r.slice(0,200)));
const rows=await page.evaluate(()=>{
  const t=document.body.innerText;
  return {oct:/01\.10\.2026|октябр/i.test(t),nov:/01\.11\.2026|ноябр/i.test(t),dec:/01\.12\.2026|декабр/i.test(t),len:t.length};
});
console.log('body:',JSON.stringify(rows));
await page.screenshot({path:'/tmp/viewcheck.png'});
await browser.close();
