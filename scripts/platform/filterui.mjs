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
await new Promise(r=>setTimeout(r,18000));
// click filter button
const c=await page.evaluate(()=>{
  const b=document.querySelector('[data-item-marker="filterButton"]');
  if(!b)return 'nofilter';
  b.dispatchEvent(new MouseEvent('click',{bubbles:true}));return 'clicked';
});
console.log('filter click:',c);
await new Promise(r=>setTimeout(r,8000));
const ui=await page.evaluate(()=>{
  // dump visible filter panel elements
  const els=Array.from(document.querySelectorAll('[class*=filter],[class*=Filter],[class*=popup],[class*=modal] *')).filter(e=>e.offsetWidth>0&&e.offsetHeight>0);
  const seen=new Set();const out=[];
  for(const e of els){
    const key=e.tagName+'.'+(e.className||'').toString().slice(0,50);
    if(seen.has(key))continue;seen.add(key);
    const r=e.getBoundingClientRect();
    if(r.top>700)continue;
    const txt=(e.innerText||'').trim().slice(0,60);
    if(txt||/input|select|button/i.test(e.tagName))out.push({tag:e.tagName,cls:key.slice(0,70),txt,ph:e.placeholder||''});
    if(out.length>60)break;
  }
  return out;
});
console.log(JSON.stringify(ui,null,1).slice(0,6000));
await page.screenshot({path:'/tmp/filterui.png'});
await browser.close();
