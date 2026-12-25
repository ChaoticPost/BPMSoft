import puppeteer from 'puppeteer';
import fs from 'fs';
const state=JSON.parse(fs.readFileSync('/tmp/bpmsoft-supervisor.state.json','utf8'));
const BASE='https://study-mirea389.cloudbpm.ru';
const browser=await puppeteer.launch({headless:true,args:['--no-sandbox','--disable-blink-features=AutomationControlled','--window-size=1600,1000'],defaultViewport:{width:1600,height:1000}});
const page=await browser.newPage(); page.setDefaultTimeout(120000);
await page.setCookie(...state.cookies);
await page.goto(BASE+'/Nui/ViewModule.aspx',{waitUntil:'domcontentloaded'});
await page.evaluate((e)=>{for(const {name,value} of e)localStorage.setItem(name,value)},state.origins[0].localStorage);
await page.reload({waitUntil:'domcontentloaded'});
await page.waitForFunction(()=>document.body.innerText.length>200,{timeout:120000});
await new Promise(r=>setTimeout(r,5000));
await page.evaluate(()=>{location.hash='#SectionModuleV2/ChuPromoCohortStat7386c037Section'});
await new Promise(r=>setTimeout(r,15000));
const out=await page.evaluate(()=>{
  const vis=e=>{const r=e.getBoundingClientRect();const s=getComputedStyle(e);return r.width>0&&r.height>0&&s.display!=='none'&&s.visibility!=='hidden';};
  // all clickable-ish elements in left/top toolbars with filter-ish names
  const els=Array.from(document.querySelectorAll('[class*=filter],[class*=Filter],[data-item-marker],.ts-button,[class*=button]')).filter(vis);
  const seen=new Set();const res=[];
  for(const e of els){
    const marker=e.getAttribute('data-item-marker')||'';
    const cls=(e.className||'').toString();
    const txt=(e.innerText||'').trim().slice(0,60);
    const key=marker||cls.slice(0,40)+'|'+txt;
    if(seen.has(key))continue;seen.add(key);
    const r=e.getBoundingClientRect();
    res.push({marker:marker||'',cls:cls.slice(0,70),txt,rect:[r.x|0,r.y|0,r.width|0,r.height|0]});
    if(res.length>80)break;
  }
  return res;
});
console.log(JSON.stringify(out,null,1).slice(0,12000));
await browser.close();
