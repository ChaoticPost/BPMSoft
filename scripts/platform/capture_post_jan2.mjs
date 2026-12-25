import puppeteer from 'puppeteer';
import fs from 'fs';
import {boot,BASE} from './filterkit.mjs';
const state=JSON.parse(fs.readFileSync('/tmp/bpmsoft-supervisor.state.json','utf8'));
const OUT='/Users/daria/Code/Projects/BPMSoft/docs/pr11-dashboards/evidence/fix9-closeout-2026-12-25';
const browser=await puppeteer.launch({headless:true,args:['--no-sandbox','--disable-blink-features=AutomationControlled','--window-size=1600,1400'],defaultViewport:{width:1600,height:1400}});
const page=await browser.newPage(); page.setDefaultTimeout(180000);
const resps=[];
page.on('response',async res=>{const u=res.url();if(u.includes('SyncReply/SelectQuery')){try{const t=await res.text();if(t.includes('yAxis')||t.includes('ChuPromoCode'))resps.push({url:u.slice(-60),body:t.slice(0,200000)});}catch{}}});
await boot(page,state);
await page.goto(BASE+'/Nui/ViewModule.aspx#SectionModuleV2/ChuPromoCodeeebe27d8Section',{waitUntil:'domcontentloaded'});
await new Promise(r=>setTimeout(r,15000));
await page.evaluate(()=>{const b=document.getElementById('view-button-AnalyticsDataView-wrapperEl');b&&b.dispatchEvent(new MouseEvent('click',{bubbles:true}));});
await new Promise(r=>setTimeout(r,45000));
for(let i=0;i<10;i++){
  await page.evaluate(()=>{document.querySelectorAll('*').forEach(e=>{if(e.scrollHeight>e.clientHeight+50&&e.clientHeight>100)e.scrollTop=e.scrollHeight;});window.scrollTo(0,document.body.scrollHeight);});
  await new Promise(r=>setTimeout(r,500));
}
await new Promise(r=>setTimeout(r,3000));
await page.screenshot({path:OUT+'/postjan-02-statuses-dash.png'});
console.log('statuses done');
fs.writeFileSync(OUT+'/postjan_statuses_netlog.json',JSON.stringify(resps));
console.log('resps:',resps.length);
await browser.close();
