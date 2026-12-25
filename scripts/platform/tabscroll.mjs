import puppeteer from 'puppeteer';
import fs from 'fs';
const state = JSON.parse(fs.readFileSync('/tmp/bpmsoft-supervisor.state.json','utf8'));
const BASE='https://study-mirea389.cloudbpm.ru';
const browser=await puppeteer.launch({headless:true,args:['--no-sandbox','--disable-blink-features=AutomationControlled','--window-size=1600,1000'],defaultViewport:{width:1600,height:1000}});
const page=await browser.newPage(); page.setDefaultTimeout(120000);
await page.setCookie(...state.cookies);
await page.goto(BASE+'/Nui/ViewModule.aspx',{waitUntil:'domcontentloaded'});
await page.evaluate((e)=>{for(const {name,value} of e)localStorage.setItem(name,value)},state.origins[0].localStorage);
await page.reload({waitUntil:'domcontentloaded'});
await page.waitForFunction(()=>document.body.innerText.length>200,{timeout:120000});
await new Promise(r=>setTimeout(r,5000));
await page.evaluate(()=>{location.hash='#DashboardsModule'});
await page.waitForFunction(()=>document.body.innerText.includes('ProfIT.'),{timeout:120000});
await new Promise(r=>setTimeout(r,8000));
// scroll the tab strip container fully right, collecting captions
const res=await page.evaluate(async()=>{
  const c=document.querySelector('.ts-tabpanel-items');
  if(!c)return {err:'no container'};
  const seen=new Map();
  const collect=()=>{c.querySelectorAll('[tabid]').forEach(e=>{const id=e.getAttribute('tabid');if(!seen.has(id))seen.set(id,(e.innerText||'').trim().slice(0,60));});};
  collect();
  // scroll in steps to the right
  for(let i=0;i<12;i++){c.scrollLeft=c.scrollWidth;c.dispatchEvent(new Event('scroll',{bubbles:true}));await new Promise(r=>setTimeout(r,400));collect();}
  return {count:seen.size,tabs:[...seen.entries()].map(([id,t])=>id.slice(0,8)+' '+t)};
});
console.log(JSON.stringify(res,null,1));
await browser.close();
