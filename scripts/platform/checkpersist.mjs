import puppeteer from 'puppeteer';
import fs from 'fs';
import {boot,BASE} from './filterkit.mjs';
const state=JSON.parse(fs.readFileSync('/tmp/bpmsoft-supervisor.state.json','utf8'));
const browser=await puppeteer.launch({headless:true,args:['--no-sandbox','--disable-blink-features=AutomationControlled','--window-size=1600,1000'],defaultViewport:{width:1600,height:1000}});
const page=await browser.newPage(); page.setDefaultTimeout(120000);
await boot(page,state);
await new Promise(r=>setTimeout(r,8000));
const st=await page.evaluate(()=>{
  const t=document.body.innerText;
  const rules=Array.from(document.querySelectorAll('.filteredit-rule')).map(e=>(e.innerText||'').replace(/\s+/g,' ').slice(0,80));
  return {hasNov:/01\.11\.2026|ноябр/i.test(t),hasOct:/01\.10\.2026|октябр/i.test(t),hasDec:/01\.12\.2026|декабр/i.test(t),rules,activeView:(document.querySelector('[id*=view-button]')||{}).outerHTML?.slice(0,100)};
});
console.log(JSON.stringify(st,null,1));
await page.screenshot({path:'/tmp/checkpersist.png'});
await browser.close();
