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
await new Promise(r=>setTimeout(r,3000));
// find VISIBLE menu items containing the text
const menus=await page.evaluate(()=>{
  const out=[];
  document.querySelectorAll('.menu-wrap').forEach(mw=>{
    if(!mw.offsetWidth||!mw.offsetHeight)return;
    const items=Array.from(mw.querySelectorAll('li')).filter(li=>li.offsetWidth&&li.offsetHeight);
    items.forEach(li=>{
      const r=li.getBoundingClientRect();
      out.push({txt:(li.innerText||'').trim().slice(0,60),x:Math.round(r.x+r.width/2),y:Math.round(r.y+r.height/2),mwId:mw.id});
    });
  });
  return out;
});
console.log('VISIBLE MENU ITEMS:',JSON.stringify(menus));
const target=menus.find(m=>m.txt.includes('Добавить условие'));
if(target){
  await page.mouse.click(target.x,target.y);
  console.log('clicked at',target.x,target.y);
}
await new Promise(r=>setTimeout(r,12000));
const ui=await page.evaluate(()=>{
  const out=[];
  document.querySelectorAll('body *').forEach(e=>{
    if(!e.offsetWidth||!e.offsetHeight)return;
    const r=e.getBoundingClientRect();
    if(r.y<140||r.y>750||r.x<240||r.x>1300)return;
    const cs=getComputedStyle(e);
    if(!['absolute','fixed'].includes(cs.position))return;
    const txt=(e.innerText||'').trim();
    out.push({tag:e.tagName,cls:(e.className||'').toString().slice(0,60),pos:cs.position,x:Math.round(r.x),y:Math.round(r.y),w:Math.round(r.width),h:Math.round(r.height),txt:txt.slice(0,150)});
  });
  return out.slice(0,50);
});
console.log(JSON.stringify(ui,null,1).slice(0,8000));
await page.screenshot({path:'/tmp/filterdetail6.png'});
await browser.close();
