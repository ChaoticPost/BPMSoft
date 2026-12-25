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
// snapshot all element signatures
const snap=()=>page.evaluate(()=>{
  const sigs=[];
  document.querySelectorAll('*').forEach(e=>{const r=e.getBoundingClientRect();if(r.width>20&&r.height>15){sigs.push((e.tagName+'|'+((e.className||'').toString().slice(0,50))+'|'+(e.innerText||'').slice(0,40)).replace(/\n/g,' '));}});
  return {count:document.querySelectorAll('*').length,sigs:sigs.slice(0,3000),bodyTxt:document.body.innerText.slice(0,3000)};
});
const before=await snap();
const c=await page.evaluate(()=>{const el=document.querySelector('.filteredit-group-rules-add');el.scrollIntoView({block:'center'});const r=el.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};});
await page.mouse.click(c.x,c.y);
await new Promise(r=>setTimeout(r,3500));
const after=await snap();
const newSigs=after.sigs.filter(s=>!before.sigs.includes(s));
console.log('elem count before/after:',before.count,after.count);
console.log('NEW SIGS:',JSON.stringify(newSigs.slice(0,60),null,1));
// also list any element whose text mentions cohort/period/source/count
const hits=await page.evaluate(()=>{
  const out=[];
  document.querySelectorAll('*').forEach(e=>{const t=(e.innerText||'').trim();if(/когорт|период|источник|получател|активац|выдан/i.test(t)&&t.length<80&&e.children.length<4){const r=e.getBoundingClientRect();if(r.width>10&&r.height>10)out.push({cls:(e.className||'').toString().slice(0,50),txt:t.slice(0,80)});}});
  return out.slice(0,30);
});
console.log('PERIOD HITS:',JSON.stringify(hits,null,1).slice(0,4000));
await page.screenshot({path:'/tmp/filterdiff.png'});
await browser.close();
