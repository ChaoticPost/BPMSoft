import puppeteer from 'puppeteer';
import fs from 'fs';
const state = JSON.parse(fs.readFileSync('/tmp/bpmsoft-supervisor.state.json','utf8'));
const BASE='https://study-mirea389.cloudbpm.ru';
const browser=await puppeteer.launch({headless:true,args:['--no-sandbox','--disable-blink-features=AutomationControlled','--window-size=1600,1400'],defaultViewport:{width:1600,height:1400}});
const page=await browser.newPage(); page.setDefaultTimeout(120000);
await page.setCookie(...state.cookies);
await page.goto(BASE+'/Nui/ViewModule.aspx',{waitUntil:'domcontentloaded'});
await page.evaluate((e)=>{for(const {name,value} of e)localStorage.setItem(name,value)},state.origins[0].localStorage);
await page.reload({waitUntil:'domcontentloaded'});
await page.waitForFunction(()=>document.body.innerText.length>200,{timeout:120000});
await new Promise(r=>setTimeout(r,5000));
await page.evaluate(()=>{location.hash='#DashboardsModule'});
await page.waitForFunction(()=>document.body.innerText.includes('ProfIT.'),{timeout:120000});
await new Promise(r=>setTimeout(r,10000));
// scroll strip fully right AND left, collect all LI captions
const res=await page.evaluate(async()=>{
  const c=document.querySelector('.ts-tabpanel-items');
  const seen=new Map();
  const collect=()=>{document.querySelectorAll('li.ts-box-sizing').forEach(e=>{const t=(e.innerText||'').trim();if(t)seen.set(t,(e.getAttribute('tabid')||e.innerHTML.slice(0,50)));});};
  collect();
  for(let i=0;i<15;i++){if(c){c.scrollLeft=c.scrollWidth;await new Promise(r=>setTimeout(r,350));}collect();}
  for(let i=0;i<15;i++){if(c){c.scrollLeft=0;await new Promise(r=>setTimeout(r,350));}collect();}
  return [...seen.entries()].map(([t,id])=>t.slice(0,55)+' => '+String(id).slice(0,45));
});
console.log(res.join('\n'));
console.log('total unique:',res.length);
await browser.close();
