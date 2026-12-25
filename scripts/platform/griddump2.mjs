import puppeteer from 'puppeteer';
import fs from 'fs';
import {boot,BASE,SECTION_HASH} from './filterkit.mjs';
const state=JSON.parse(fs.readFileSync('/tmp/bpmsoft-supervisor.state.json','utf8'));
const browser=await puppeteer.launch({headless:true,args:['--no-sandbox','--disable-blink-features=AutomationControlled','--window-size=1600,1000'],defaultViewport:{width:1600,height:1000}});
const page=await browser.newPage(); page.setDefaultTimeout(120000);
const posts=[];
page.on('request',r=>{try{if(r.url().includes('DataService')&&r.method()==='POST'){const pd=r.postData()||'';posts.push({url:r.url().split('/').pop(),hasCohort:pd.includes('ChuPromoCohortStat'),body:pd.slice(0,1500)});}}catch(e){}});
const resps=[];
page.on('response',async r=>{try{if(r.url().includes('DataService')&&r.request().method()==='POST'){const pd=r.request().postData()||'';if(pd.includes('ChuPromoCohortStat')){const t=await r.text();resps.push({status:r.status(),len:t.length,body:t.slice(0,4000)});}}}catch(e){}});
await boot(page,state);
await page.goto(BASE+'/Nui/ViewModule.aspx'+SECTION_HASH,{waitUntil:'domcontentloaded'});
await new Promise(r=>setTimeout(r,18000));
// check pressed states
const pressed=await page.evaluate(()=>['view-button-GridDataView-wrapperEl','view-button-AnalyticsDataView-wrapperEl'].map(id=>{const b=document.getElementById(id);return id+':'+(b?b.className:'MISSING');}));
console.log('BEFORE:',pressed);
const pos=await page.evaluate(()=>{const b=document.getElementById('view-button-GridDataView-wrapperEl');if(!b)return null;const r=b.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};});
if(pos){await page.mouse.click(pos.x,pos.y);console.log('clicked',pos);}
await new Promise(r=>setTimeout(r,20000));
const pressed2=await page.evaluate(()=>['view-button-GridDataView-wrapperEl','view-button-AnalyticsDataView-wrapperEl'].map(id=>{const b=document.getElementById(id);return id+':'+(b?b.className:'MISSING');}));
console.log('AFTER:',pressed2);
const dom=await page.evaluate(()=>{
  const g=document.querySelector('[id*="DataGrid"],[class*="grid"]');
  const rows=document.querySelectorAll('.x-grid-row,.grid-row,.gridrecordrow,[class*="recordrow" i]');
  const cont=document.getElementById('ChuPromoCohortStat7386c037SectionDataGridContainerContainer');
  return {rows:rows.length, contHtml: cont?cont.innerHTML.slice(0,500):'NO CONT', bodyText: document.body.innerText.slice(0,300)};
});
console.log('DOM:',JSON.stringify(dom).slice(0,1200));
console.log('=== POSTS:',posts.length);
posts.forEach((p,i)=>console.log(i,p.url,'cohort:'+p.hasCohort,'|',p.body.slice(0,200).replace(/\n/g,' ')));
console.log('=== RESPONSES:',resps.length);
resps.forEach((q,i)=>console.log(`--- RESP${i} ${q.status} len=${q.len}\n${q.body.slice(0,2500)}`));
await browser.close();
