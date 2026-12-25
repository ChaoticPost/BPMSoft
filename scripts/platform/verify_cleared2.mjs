import puppeteer from 'puppeteer';
import fs from 'fs';
import {boot,ensureFilterEdit,BASE,SECTION_HASH} from './filterkit.mjs';
const state=JSON.parse(fs.readFileSync('/tmp/bpmsoft-supervisor.state.json','utf8'));
const OUT='/Users/daria/Code/Projects/BPMSoft/docs/pr13-dashboards/evidence/fix9-closeout-2026-12-25';
const browser=await puppeteer.launch({headless:true,args:['--no-sandbox','--disable-blink-features=AutomationControlled','--window-size=1600,1000'],defaultViewport:{width:1600,height:1000}});
const page=await browser.newPage(); page.setDefaultTimeout(120000);
await boot(page,state);
// force navigation to section via full URL
await page.goto(BASE+'/Nui/ViewModule.aspx'+SECTION_HASH,{waitUntil:'domcontentloaded'});
await page.waitForFunction(()=>document.body.innerText.includes('Статистика когорт'),{timeout:120000});
await new Promise(r=>setTimeout(r,10000));
await ensureFilterEdit(page);
await new Promise(r=>setTimeout(r,8000));
const grid=await page.evaluate(()=>{
  const t=document.body.innerText;
  const rows=Array.from(document.querySelectorAll('tr,[class*=row]')).map(e=>(e.innerText||'').replace(/\s+/g,' ')).filter(x=>/2026-1[012]|GAME|TEST/.test(x));
  return {oct:/01\.10\.2026|октябр/i.test(t),nov:/01\.11\.2026|ноябр/i.test(t),dec:/01\.12\.2026|декабр/i.test(t),rowTexts:rows.slice(0,12),hasGrid:/Рассчитано|Выдано промокодов|Получателей/.test(t)};
});
console.log('GRID:',JSON.stringify(grid,null,1));
await page.screenshot({path:OUT+'/fix9-closeout-11c-filter-cleared.png'});
await browser.close();
