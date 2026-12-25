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
await new Promise(r=>setTimeout(r,8000));
// ensure panel open: click filterButton->menu->add condition if needed
let ph=await page.evaluate(()=>{const e=document.getElementById('filteredit');return e?e.offsetHeight:0;});
if(ph<100){
  const pos=await page.evaluate(()=>{const b=document.querySelector('[data-item-marker="filterButton"]');if(!b||!b.offsetWidth)return null;const r=b.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};});
  if(pos){await page.mouse.click(pos.x,pos.y);await new Promise(r=>setTimeout(r,2500));
    const mi=await page.evaluate(()=>{const items=Array.from(document.querySelectorAll('.menu-wrap li')).filter(li=>li.offsetWidth&&li.offsetHeight);const it=items.find(e=>(e.innerText||'').includes('Добавить условие'));if(!it)return null;const r=it.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};});
    if(mi){await page.mouse.click(mi.x,mi.y);await new Promise(r=>setTimeout(r,6000));}}
}
// dump panel innerText + element classes
const before=await page.evaluate(()=>{const fe=document.getElementById('filteredit');return fe?fe.innerText:'nopanel';});
console.log('PANEL TEXT BEFORE:',JSON.stringify(before.slice(0,500)));
const add=await page.evaluate(()=>{
  const els=Array.from(document.querySelectorAll('#filteredit [class*=add], #filteredit span, #filteredit div')).filter(e=>e.offsetWidth&&e.offsetHeight&&(e.innerText||'').trim()==='Добавить условие');
  if(!els.length)return null;const r=els[0].getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2,cls:els[0].className};
});
console.log('add:',JSON.stringify(add));
if(add){await page.mouse.click(add.x,add.y);await new Promise(r=>setTimeout(r,6000));}
const after=await page.evaluate(()=>{const fe=document.getElementById('filteredit');return fe?fe.innerText:'nopanel';});
console.log('PANEL TEXT AFTER:',JSON.stringify(after.slice(0,800)));
// dump all elements inside panel now
const els=await page.evaluate(()=>{
  const fe=document.getElementById('filteredit');if(!fe)return [];
  const out=[];
  fe.querySelectorAll('*').forEach(e=>{
    if(!e.offsetWidth||!e.offsetHeight)return;
    const r=e.getBoundingClientRect();
    const txt=(e.innerText||'').trim();
    if(txt||/INPUT|SELECT|BUTTON/.test(e.tagName)){
      out.push({tag:e.tagName,cls:(e.className||'').toString().slice(0,60),txt:txt.slice(0,60),x:Math.round(r.x),y:Math.round(r.y),w:Math.round(r.width)});
    }
  });
  return out.slice(0,80);
});
console.log(JSON.stringify(els,null,1).slice(0,8000));
await page.screenshot({path:'/tmp/filtercond2.png'});
await browser.close();
