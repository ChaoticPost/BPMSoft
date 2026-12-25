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
await page.waitForFunction(()=>{const e=document.getElementById('filteredit');return e&&e.offsetHeight>100;},{timeout:60000}).catch(()=>{});
await new Promise(r=>setTimeout(r,8000));
let ph=await page.evaluate(()=>{const e=document.getElementById('filteredit');return e?e.offsetHeight:0;});
if(ph<100){
  const pos=await page.evaluate(()=>{const b=document.querySelector('[data-item-marker="filterButton"]');if(!b||!b.offsetWidth)return null;const r=b.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};});
  await page.mouse.click(pos.x,pos.y);await new Promise(r=>setTimeout(r,2500));
  const mi=await page.evaluate(()=>{const items=Array.from(document.querySelectorAll('.menu-wrap li')).filter(li=>li.offsetWidth&&li.offsetHeight);const it=items.find(e=>(e.innerText||'').includes('Добавить условие'));if(!it)return null;const r=it.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};});
  if(mi){await page.mouse.click(mi.x,mi.y);await new Promise(r=>setTimeout(r,6000));}
}
const c=await page.evaluate(()=>{const el=document.querySelector('.filteredit-group-rules-add');el.scrollIntoView({block:'center'});const r=el.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};});
await page.mouse.click(c.x,c.y);
await new Promise(r=>setTimeout(r,3000));
const cb=await page.evaluate(()=>{const el=document.getElementById('itemComboBox-el');if(!el)return null;const r=el.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};});
await page.mouse.click(cb.x,cb.y);
await new Promise(r=>setTimeout(r,2000));
await page.keyboard.type('Месяц когорты',{delay:40});
await new Promise(r=>setTimeout(r,2500));
const target=await page.evaluate(()=>{
  const items=Array.from(document.querySelectorAll('.listview li'));
  const it=items.find(e=>(e.innerText||'').trim()==='Месяц когорты'&&e.getBoundingClientRect().width>0);
  if(!it)return null;const r=it.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};
});
if(target){await page.mouse.click(target.x,target.y);await new Promise(r=>setTimeout(r,1500));}
const sel=await page.evaluate(()=>{const el=document.querySelector('[data-item-marker="select-button"]');if(!el)return null;const r=el.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};});
if(sel){await page.mouse.click(sel.x,sel.y);await new Promise(r=>setTimeout(r,2500));}
// try DOUBLE click on inner rule-right span
const inner=await page.evaluate(()=>{
  const el=document.querySelector('.filteredit-rule-right');
  if(!el)return null;el.scrollIntoView({block:'center'});const r=el.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2,cls:(el.className||'').toString().slice(0,70)};
});
console.log('INNER:',JSON.stringify(inner));
if(inner){await page.mouse.click(inner.x,inner.y,{clickCount:2});await new Promise(r=>setTimeout(r,2500));}
const st=await page.evaluate(()=>{
  const fe=document.getElementById('filteredit');
  const vis=e=>{const r=e.getBoundingClientRect();return r.width>15&&r.height>10;};
  const inps=Array.from(fe.querySelectorAll('input,textarea,[contenteditable=true]')).filter(vis).map(e=>({tag:e.tagName,id:e.id,cls:(e.className||'').toString().slice(0,60),ph:e.placeholder||'',rect:(()=>{const r=e.getBoundingClientRect();return [r.x|0,r.y|0,r.width|0,r.height|0]})()}));
  const popups=Array.from(document.querySelectorAll('[class*=datepicker],[class*=calendar],[class*=popup],[class*=dropdown-list]')).filter(e=>{const r=e.getBoundingClientRect();return r.width>30&&r.height>30;}).map(e=>({cls:(e.className||'').toString().slice(0,60),rect:(()=>{const r=e.getBoundingClientRect();return [r.x|0,r.y|0,r.width|0,r.height|0]})()}));
  return {panelTxt:fe.innerText.slice(0,300),inps,popups:popups.slice(0,8)};
});
console.log(JSON.stringify(st,null,1).slice(0,5000));
await page.screenshot({path:'/tmp/filtervalue3.png'});
await browser.close();
