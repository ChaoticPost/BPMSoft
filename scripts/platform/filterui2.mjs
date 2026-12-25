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
// ensure grid view
await page.evaluate(()=>{const b=document.getElementById('view-button-GridDataView-wrapperEl');b&&b.dispatchEvent(new MouseEvent('click',{bubbles:true}));});
await new Promise(r=>setTimeout(r,8000));
await page.evaluate(()=>{const b=document.querySelector('[data-item-marker="filterButton"]');b&&b.dispatchEvent(new MouseEvent('click',{bubbles:true}));});
await new Promise(r=>setTimeout(r,8000));
// dump ALL newly visible overlay/popup content
const ui=await page.evaluate(()=>{
  const cands=Array.from(document.querySelectorAll('body > div, [class*=popup],[class*=Popup],[class*=overlay],[class*=modal],[class*=filter-detail],[class*=FilterDetail],[id*=filter],[id*=Filter]'));
  const out=[];
  for(const e of cands){
    if(!e.offsetWidth||!e.offsetHeight)continue;
    const r=e.getBoundingClientRect();
    const txt=(e.innerText||'').trim();
    if(txt.length<3||txt.length>3000)continue;
    out.push({cls:(e.className||'').toString().slice(0,80),id:e.id||'',x:Math.round(r.x),y:Math.round(r.y),w:Math.round(r.width),h:Math.round(r.height),txt:txt.slice(0,300)});
  }
  return out.slice(0,25);
});
console.log(JSON.stringify(ui,null,1).slice(0,7000));
await page.screenshot({path:'/tmp/filterui2.png'});
await browser.close();
