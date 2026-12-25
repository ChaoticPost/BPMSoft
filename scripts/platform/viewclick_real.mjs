import puppeteer from 'puppeteer';
import fs from 'fs';
import {boot,BASE,SECTION_HASH} from './filterkit.mjs';
const state=JSON.parse(fs.readFileSync('/tmp/bpmsoft-supervisor.state.json','utf8'));
const browser=await puppeteer.launch({headless:true,args:['--no-sandbox','--disable-blink-features=AutomationControlled','--window-size=1600,1000'],defaultViewport:{width:1600,height:1000}});
const page=await browser.newPage(); page.setDefaultTimeout(120000);
const gridReqs=[];
page.on('request',req=>{const pd=req.postData()||'';if(pd.includes('"rootSchemaName":"ChuPromoCohortStat"')&&!pd.includes('EntryPointsCount'))gridReqs.push(1);});
await boot(page,state);
await page.goto(BASE+'/Nui/ViewModule.aspx'+SECTION_HASH,{waitUntil:'domcontentloaded'});
await new Promise(r=>setTimeout(r,20000));
// real mouse click on GridDataView button center
const pos=await page.evaluate(()=>{const b=document.getElementById('view-button-GridDataView-wrapperEl');if(!b)return null;b.scrollIntoView({block:'center'});const r=b.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};});
console.log('btn pos:',JSON.stringify(pos));
if(pos){await page.mouse.click(pos.x,pos.y);}
await new Promise(r=>setTimeout(r,15000));
const st=await page.evaluate(()=>{
  const g=document.getElementById('view-button-GridDataView-wrapperEl');
  const a=document.getElementById('view-button-AnalyticsDataView-wrapperEl');
  const t=document.body.innerText;
  return {gridPressed:g&&g.className.includes('pressed'),anPressed:a&&a.className.includes('pressed'),oct:/01\.10\.2026|октябр/i.test(t),nov:/01\.11\.2026|ноябр/i.test(t),dec:/01\.12\.2026|декабр/i.test(t)};
});
console.log('state:',JSON.stringify(st),'gridReqs:',gridReqs.length);
await page.screenshot({path:'/tmp/viewclick.png'});
await browser.close();
