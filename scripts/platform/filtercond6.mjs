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
// instrument: watch DOM mutations inside filteredit + any new menus
await page.evaluate(()=>{
  window.__mut=[];
  const fe=document.getElementById('filteredit');
  if(fe){new MutationObserver(ms=>{ms.forEach(m=>{if(m.addedNodes.length)window.__mut.push('FE+'+m.addedNodes.length+' @'+Date.now())})}).observe(fe,{childList:true,subtree:true});}
  document.body.addEventListener('click',e=>{window.__mut.push('click '+e.target.className+' @'+Date.now())},true);
});
const c=await page.evaluate(()=>{const el=document.querySelector('.filteredit-group-rules-add');if(!el)return null;el.scrollIntoView({block:'center'});const r=el.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};});
console.log('clicking',JSON.stringify(c));
await page.mouse.click(c.x,c.y);
await new Promise(r=>setTimeout(r,3000));
const st=await page.evaluate(()=>{
  const menus=Array.from(document.querySelectorAll('.menu-wrap,.x-menu,[class*=menu]')).filter(e=>e.offsetWidth&&e.offsetHeight&&e.getBoundingClientRect().width>50).map(e=>({cls:(e.className||'').toString().slice(0,50),txt:(e.innerText||'').slice(0,200)}));
  return {mut:window.__mut.slice(0,30),menus:menus.slice(0,10),listKids:(document.querySelector('.filteredit-group-rules-list')||{children:[]}).children.length};
});
console.log(JSON.stringify(st,null,1).slice(0,4000));
await page.screenshot({path:'/tmp/filtercond6.png'});
await browser.close();
