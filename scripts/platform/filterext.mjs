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
await page.evaluate(()=>{const b=document.getElementById('view-button-GridDataView-wrapperEl');b&&b.dispatchEvent(new MouseEvent('click',{bubbles:true}));});
let pos=null;
for(let i=0;i<20;i++){
  pos=await page.evaluate(()=>{const b=document.querySelector('[data-item-marker="filterButton"]');if(!b||!b.offsetWidth)return null;const r=b.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};});
  if(pos)break;await new Promise(r=>setTimeout(r,2000));
}
await page.mouse.click(pos.x,pos.y);
await new Promise(r=>setTimeout(r,2500));
const mi=await page.evaluate(()=>{
  const items=Array.from(document.querySelectorAll('.menu-wrap li'));
  const it=items.find(e=>(e.innerText||'').includes('расширенный режим'));
  if(!it)return null;const r=it.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2,txt:it.innerText};
});
console.log('extmenu:',JSON.stringify(mi));
if(mi){await page.mouse.click(mi.x,mi.y);}
await new Promise(r=>setTimeout(r,15000));
console.log('hash:',await page.evaluate(()=>location.hash));
// dump visible form controls
const ui=await page.evaluate(()=>{
  const out=[];
  document.querySelectorAll('input,select,textarea,.t-edit,[class*=lookup],[class*=Lookup]').forEach(e=>{
    if(!e.offsetWidth||!e.offsetHeight)return;
    const r=e.getBoundingClientRect();
    out.push({tag:e.tagName,cls:(e.className||'').toString().slice(0,60),ph:e.placeholder||'',txt:(e.innerText||'').slice(0,40),x:Math.round(r.x),y:Math.round(r.y)});
  });
  return out.slice(0,50);
});
console.log(JSON.stringify(ui,null,1).slice(0,5000));
await page.screenshot({path:'/tmp/filterext.png'});
await browser.close();
