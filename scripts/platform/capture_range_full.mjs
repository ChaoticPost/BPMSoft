import puppeteer from 'puppeteer';
import fs from 'fs';
import {boot} from './filterkit.mjs';
const state=JSON.parse(fs.readFileSync('/tmp/bpmsoft-supervisor.state.json','utf8'));
const OUT='/Users/daria/Code/Projects/BPMSoft/docs/pr13-dashboards/evidence/fix9-closeout-2026-12-25';
const browser=await puppeteer.launch({headless:true,args:['--no-sandbox','--disable-blink-features=AutomationControlled','--window-size=1600,1000'],defaultViewport:{width:1600,height:1000}});
const page=await browser.newPage(); page.setDefaultTimeout(180000);
const resps=[];
page.on('response',async res=>{const u=res.url();if(u.includes('SyncReply/SelectQuery')){let t='';try{t=await res.text();}catch{}resps.push({status:res.status(),body:t});}});
await boot(page,state);
await new Promise(r=>setTimeout(r,9000));
await page.evaluate(()=>{const b=document.getElementById('view-button-GridDataView-wrapperEl');b&&b.dispatchEvent(new MouseEvent('click',{bubbles:true}));});
await new Promise(r=>setTimeout(r,6000));
resps.length=0;
await page.evaluate(()=>{const b=document.getElementById('view-button-AnalyticsDataView-wrapperEl');b&&b.dispatchEvent(new MouseEvent('click',{bubbles:true}));});
await new Promise(r=>setTimeout(r,45000));
console.log('RESPONSES:',resps.length);
const slim=resps.map((r,i)=>{
  let months=[];try{const j=JSON.parse(r.body);months=(j.rows||[]).map(x=>x.Month).filter(m=>m!==undefined);}catch{}
  return {i,status:r.status,len:r.body.length,rowConfig:Object.keys(JSON.parse(r.body).rowConfig||{}).join(','),months,rowCount:(JSON.parse(r.body).rows||[]).length};
});
console.log(JSON.stringify(slim,null,1));
fs.writeFileSync(OUT+'/filter_range_chart_bodies.json',JSON.stringify(resps.map(r=>r.body),null,1));
await page.screenshot({path:OUT+'/fix9-closeout-11b-filter-range-dashboard.png'});
await browser.close();
