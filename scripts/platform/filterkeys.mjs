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
let ph=await page.evaluate(()=>{const e=document.getElementById('filteredit');return e?e.offsetHeight:0;});
if(ph<100){
  const pos=await page.evaluate(()=>{const b=document.querySelector('[data-item-marker="filterButton"]');if(!b||!b.offsetWidth)return null;const r=b.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};});
  await page.mouse.click(pos.x,pos.y);await new Promise(r=>setTimeout(r,2500));
  const mi=await page.evaluate(()=>{const items=Array.from(document.querySelectorAll('.menu-wrap li')).filter(li=>li.offsetWidth&&li.offsetHeight);const it=items.find(e=>(e.innerText||'').includes('Добавить условие'));if(!it)return null;const r=it.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};});
  if(mi){await page.mouse.click(mi.x,mi.y);await new Promise(r=>setTimeout(r,6000));}
}
// check BPMSoft globals for module/viewmodel access
const g=await page.evaluate(()=>{
  const keys=Object.keys(window.BPMSoft||{}).filter(k=>/filter|section|view|module|sandbox|history/i.test(k));
  const all=Object.keys(window.BPMSoft||{});
  return {filterKeys:keys, totalKeys:all.length, sample:all.slice(0,60)};
});
console.log('GLOBALS',JSON.stringify(g,null,1).slice(0,3000));
// try el.click() and full event seq
const r1=await page.evaluate(()=>{
  const el=document.querySelector('.filteredit-group-rules-add');
  if(!el)return 'noel';
  el.click();
  return 'clicked';
});
await new Promise(r=>setTimeout(r,2500));
const st1=await page.evaluate(()=>({listKids:(document.querySelector('.filteredit-group-rules-list')||{children:[]}).children.length,txt:(document.getElementById('filteredit')||{innerText:''}).innerText.slice(0,200)}));
console.log('after el.click():',JSON.stringify(st1));
// check for any dropdown/menu that appeared
const menu=await page.evaluate(()=>{
  const cands=Array.from(document.querySelectorAll('[class*=dropdown],[class*=popup],[class*=menu],[class*=column-picker],[class*=filter-column]')).filter(e=>{const r=e.getBoundingClientRect();return r.width>50&&r.height>50&&r.top>=0&&r.left>=0;});
  return cands.slice(0,10).map(e=>({cls:(e.className||'').toString().slice(0,70),txt:(e.innerText||'').slice(0,150)}));
});
console.log('menus:',JSON.stringify(menu,null,1).slice(0,3000));
await page.screenshot({path:'/tmp/filterkeys.png'});
await browser.close();
