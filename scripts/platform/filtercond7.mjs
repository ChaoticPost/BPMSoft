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
const info=await page.evaluate(()=>{
  const el=document.querySelector('.filteredit-group-rules-add');
  if(!el)return 'NOEL';
  el.scrollIntoView({block:'center'});
  const r=el.getBoundingClientRect();
  const cx=r.x+r.width/2, cy=r.y+r.height/2;
  const top=document.elementFromPoint(cx,cy);
  const chain=[];let n=el;while(n&&n!==document.body){chain.push(n.tagName+'.'+(n.className||'').toString().slice(0,40));n=n.parentElement;}
  return {rect:{x:r.x,y:r.y,w:r.width,h:r.height},cx,cy,topEl:top?(top.tagName+'.'+(top.className||'').toString().slice(0,60)+' :: '+(top.innerText||'').slice(0,30)):'null',chain:chain.slice(0,8),extCmp:!!(window.Ext&&Ext.getCmp&&el.id)};
});
console.log(JSON.stringify(info,null,1));
if(info.rect&&info.rect.w>0){
  // full mouse sequence on element center
  await page.mouse.move(info.cx,info.cy);await new Promise(r=>setTimeout(r,300));
  await page.mouse.down();await new Promise(r=>setTimeout(r,80));await page.mouse.up();await new Promise(r=>setTimeout(r,300));
  await new Promise(r=>setTimeout(r,2500));
  const st=await page.evaluate(()=>({
    listKids:(document.querySelector('.filteredit-group-rules-list')||{children:[]}).children.length,
    panelTxt:(document.getElementById('filteredit')||{innerText:''}).innerText.slice(0,300),
    // check for Ext menu or new floating elements
    floats:Array.from(document.querySelectorAll('body > div, .x-layer, .x-menu')).filter(e=>{const s=getComputedStyle(e);return (s.position==='fixed'||s.position==='absolute')&&e.offsetWidth>100&&e.offsetHeight>50&&e.getBoundingClientRect().top>0}).map(e=>(e.className||'').toString().slice(0,60)).slice(0,10)
  }));
  console.log(JSON.stringify(st,null,1));
  await page.screenshot({path:'/tmp/filtercond7.png'});
}
await browser.close();
