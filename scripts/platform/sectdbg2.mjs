import puppeteer from 'puppeteer';
import fs from 'fs';
import {boot,BASE,SECTION_HASH} from './filterkit.mjs';
const state=JSON.parse(fs.readFileSync('/tmp/bpmsoft-supervisor.state.json','utf8'));
const browser=await puppeteer.launch({headless:true,args:['--no-sandbox','--disable-blink-features=AutomationControlled','--window-size=1600,1000'],defaultViewport:{width:1600,height:1000}});
const page=await browser.newPage(); page.setDefaultTimeout(120000);
const net=[];
page.on('request',req=>{const pd=req.postData()||'';if(pd.includes('SelectQuery')||pd.includes('CohortStat'))net.push({t:'req',u:req.url().slice(-60),pd:pd.slice(0,400)});});
page.on('response',async res=>{const u=res.url();if(u.includes('SyncReply/SelectQuery')){let t='';try{t=await res.text();}catch{}net.push({t:'resp',s:res.status(),b:t.slice(0,500)});}});
await boot(page,state);
await page.goto(BASE+'/Nui/ViewModule.aspx'+SECTION_HASH,{waitUntil:'domcontentloaded'});
await new Promise(r=>setTimeout(r,25000));
// inspect grid-related DOM
const dom=await page.evaluate(()=>{
  const grids=document.querySelectorAll('[class*=grid],[class*=Grid],[id*=grid],[class*=section]');
  const info=[];
  grids.forEach(g=>{const r=g.getBoundingClientRect();if(r.width>50)info.push({cls:(g.className||'').toString().slice(0,60),id:g.id,w:Math.round(r.width),h:Math.round(r.height),txt:(g.innerText||'').replace(/\s+/g,' ').slice(0,80)});});
  return info.slice(0,15);
});
console.log('DOM grids:',JSON.stringify(dom,null,1));
console.log('NET:',net.length);
net.slice(0,15).forEach(n=>console.log(n.t,n.s||'',(n.u||''),(n.pd||n.b||'').slice(0,150)));
await page.screenshot({path:'/tmp/sectdbg2.png'});
await browser.close();
