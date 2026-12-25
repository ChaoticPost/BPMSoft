import puppeteer from 'puppeteer';
import fs from 'fs';
import {boot,BASE} from './filterkit.mjs';
const state=JSON.parse(fs.readFileSync('/tmp/bpmsoft-supervisor.state.json','utf8'));
const OUT='/Users/daria/Code/Projects/BPMSoft/docs/pr13-dashboards/evidence/fix9-closeout-2026-12-25';
const browser=await puppeteer.launch({headless:true,args:['--no-sandbox','--disable-blink-features=AutomationControlled','--window-size=1600,1000'],defaultViewport:{width:1600,height:1000}});
const page=await browser.newPage(); page.setDefaultTimeout(120000);
const chartResp=[];
page.on('response',async res=>{const u=res.url();if(u.includes('SyncReply/SelectQuery')){try{const t=await res.text();if(t.includes('ChuPromoCohortStat'))chartResp.push(t.slice(0,3000));}catch{}}});
await boot(page,state);
await new Promise(r=>setTimeout(r,8000));
// confirm current filter state + active view
const st=await page.evaluate(()=>{const t=document.body.innerText;const rules=Array.from(document.querySelectorAll('.filteredit-rule')).map(e=>(e.innerText||'').replace(/\s+/g,' ').slice(0,50));return {hasOct:/01\.10\.2026|октябр/i.test(t),hasNov:/01\.11\.2026|ноябр/i.test(t),hasDec:/01\.12\.2026|декабр/i.test(t),rules};});
console.log('STATE:',JSON.stringify(st));
// go to grid view first to ensure filteredit state, then switch to dashboard capturing queries
await page.evaluate(()=>{const b=document.getElementById('view-button-GridDataView-wrapperEl');b&&b.dispatchEvent(new MouseEvent('click',{bubbles:true}));});
await new Promise(r=>setTimeout(r,8000));
chartResp.length=0;
await page.evaluate(()=>{const b=document.getElementById('view-button-AnalyticsDataView-wrapperEl');b&&b.dispatchEvent(new MouseEvent('click',{bubbles:true}));});
await new Promise(r=>setTimeout(r,16000));
await new Promise(r=>setTimeout(r,8000));
console.log('RESPONSES:',chartResp.length);
chartResp.forEach((r,i)=>{
  const names=[...new Set((r.match(/"ChuName":"[^"]+"/g)||[]))];
  const periods=[...new Set((r.match(/"ChuCohortPeriod":"[^"]+"/g)||[]))];
  const srcs=[...new Set((r.match(/"displayValue":"(GAME|TEST)"/g)||[]))];
  console.log('CR'+i,'names:',JSON.stringify(names),'periods:',JSON.stringify(periods),'srcs:',JSON.stringify(srcs));
});
fs.writeFileSync(OUT+'/filter_range_chart_resp.json',JSON.stringify(chartResp,null,1));
await page.screenshot({path:OUT+'/fix9-closeout-11b-filter-range-dashboard.png'});
await browser.close();
