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
// scroll strip right to render all tabs, then click f0723bc9 tab
await page.evaluate(async()=>{
  const c=document.querySelector('.ts-tabpanel-items');
  if(c){for(let i=0;i<10;i++){c.scrollLeft=c.scrollWidth;await new Promise(r=>setTimeout(r,300));}}
});
await new Promise(r=>setTimeout(r,2000));
const clicked=await page.evaluate(()=>{
  const el=document.querySelector('[tabid="f0723bc9-799c-486f-8724-5057d08a5d57"]');
  if(!el)return 'NOTFOUND';
  el.dispatchEvent(new MouseEvent('click',{bubbles:true}));
  return 'clicked';
});
console.log('click:',clicked);
await new Promise(r=>setTimeout(r,15000));
// dump dashboard area: widget captions + filter controls
const info=await page.evaluate(()=>{
  const bodyTxt=document.body.innerText;
  const captions=[];
  document.querySelectorAll('[class*=caption],[class*=title],[class*=widget]').forEach(e=>{
    const t=(e.innerText||'').trim();
    if(t&&t.length<120&&e.offsetWidth>0&&!captions.includes(t))captions.push(t);
  });
  const btns=Array.from(document.querySelectorAll('button,[role=button],.t-btn-wrapper,[data-item-marker]')).filter(e=>e.offsetWidth>0).map(e=>((e.innerText||'').trim()+'|'+(e.getAttribute('data-item-marker')||'')+'|'+(e.getAttribute('aria-label')||'')).slice(0,80)).filter(t=>t.replace(/\|/g,'').trim());
  return {hash:location.hash,captions:[...new Set(captions)].slice(0,50),btns:[...new Set(btns)].slice(0,60)};
});
console.log(JSON.stringify(info,null,1));
await page.screenshot({path:'/tmp/cohortdash.png'});
await browser.close();
