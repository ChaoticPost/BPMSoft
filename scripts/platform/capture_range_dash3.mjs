import puppeteer from 'puppeteer';
import fs from 'fs';
import {boot,BASE} from './filterkit.mjs';
const state=JSON.parse(fs.readFileSync('/tmp/bpmsoft-supervisor.state.json','utf8'));
const OUT='/Users/daria/Code/Projects/BPMSoft/docs/pr13-dashboards/evidence/fix9-closeout-2026-12-25';
const browser=await puppeteer.launch({headless:true,args:['--no-sandbox','--disable-blink-features=AutomationControlled','--window-size=1600,1000'],defaultViewport:{width:1600,height:1000}});
const page=await browser.newPage(); page.setDefaultTimeout(180000);
const cap=[];
page.on('request',req=>{const u=req.url();if(u.includes('SyncReply/SelectQuery')){try{const p=JSON.parse(req.postData()||'{}');if(p.rootSchemaName==='ChuPromoCohortStat')cap.push({t:'req',body:req.postData()});}catch{}}});
page.on('response',async res=>{const u=res.url();if(u.includes('SyncReply/SelectQuery')){try{const t=await res.text();if(t.includes('ChuPromoCohortPeriod')||t.includes('ChuName'))cap.push({t:'resp',body:t.slice(0,4000)});}catch{}}});
await boot(page,state);
await new Promise(r=>setTimeout(r,10000));
console.log('URL:',page.url());
// ensure range filter still applied: check grid text on GridDataView
await page.evaluate(()=>{const b=document.getElementById('view-button-GridDataView-wrapperEl');b&&b.dispatchEvent(new MouseEvent('click',{bubbles:true}));});
await new Promise(r=>setTimeout(r,6000));
const grid=await page.evaluate(()=>{const t=document.body.innerText;return {oct:/01\.10\.2026|октябр/i.test(t),nov:/01\.11\.2026|ноябр/i.test(t),dec:/01\.12\.2026|декабр/i.test(t)};});
console.log('GRID before switch:',JSON.stringify(grid));
// switch to AnalyticsDataView and wait for UserProfile save
cap.length=0;
await page.evaluate(()=>{const b=document.getElementById('view-button-AnalyticsDataView-wrapperEl');b&&b.dispatchEvent(new MouseEvent('click',{bubbles:true}));});
await new Promise(r=>setTimeout(r,12000));
console.log('CAP after switch:',cap.length,'reqs:',cap.filter(c=>c.t==='req').length);
cap.forEach((c,i)=>{if(c.t==='req'){try{const q=JSON.parse(c.body);const f=JSON.stringify(q.filters);console.log('REQ'+i,'qk',q.queryKind,'fltHasPeriod:',f.includes('ChuCohortPeriod'),'flt:',f.slice(0,500));}catch(e){console.log('REQ'+i,'parse err')}}});
await page.screenshot({path:OUT+'/fix9-closeout-11b-filter-range-dashboard.png'});
fs.writeFileSync(OUT+'/filter_range_netlog.json',JSON.stringify(cap,null,1));
await browser.close();
