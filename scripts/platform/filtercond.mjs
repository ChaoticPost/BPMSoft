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
await page.waitForFunction(()=>document.body.innerText.includes('Фильтры/группы')||document.body.innerText.includes('Статистика'),{timeout:120000});
await new Promise(r=>setTimeout(r,15000));
await page.evaluate(()=>{const b=document.getElementById('view-button-GridDataView-wrapperEl');b&&b.dispatchEvent(new MouseEvent('click',{bubbles:true}));});
let pos=null;
for(let i=0;i<20;i++){
  pos=await page.evaluate(()=>{const b=document.querySelector('[data-item-marker="filterButton"]');if(!b||!b.offsetWidth)return null;const r=b.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};});
  if(pos)break;await new Promise(r=>setTimeout(r,2000));
}
// open filter panel via button menu -> "Добавить условие" opens panel; try direct: click filterButton then menu item
await page.mouse.click(pos.x,pos.y);
await new Promise(r=>setTimeout(r,2500));
// if panel not open, click menu item
let panelOpen=await page.evaluate(()=>!!document.getElementById('filteredit')&&document.getElementById('filteredit').offsetHeight>100);
console.log('panelOpen after menu:',panelOpen);
if(!panelOpen){
  const mi=await page.evaluate(()=>{
    const items=Array.from(document.querySelectorAll('.menu-wrap li')).filter(li=>li.offsetWidth&&li.offsetHeight);
    const it=items.find(e=>(e.innerText||'').includes('Добавить условие'));
    if(!it)return null;const r=it.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};
  });
  console.log('mi',JSON.stringify(mi));
  if(mi){await page.mouse.click(mi.x,mi.y);await new Promise(r=>setTimeout(r,6000));}
}
panelOpen=await page.evaluate(()=>{const e=document.getElementById('filteredit');return e?e.offsetHeight:0;});
console.log('panel height:',panelOpen);
// click "Добавить условие" inside panel
const add=await page.evaluate(()=>{
  const els=Array.from(document.querySelectorAll('.filteredit-group-rules-add, .filteredit [class*=add]'));
  const el=els.find(e=>e.offsetWidth&&e.offsetHeight&&(e.innerText||'').includes('Добавить условие'))||els[0];
  if(!el)return null;const r=el.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2,cls:el.className};
});
console.log('addcond:',JSON.stringify(add));
if(add){await page.mouse.click(add.x,add.y);await new Promise(r=>setTimeout(r,5000));}
// dump condition row controls
const ui=await page.evaluate(()=>{
  const fe=document.getElementById('filteredit');if(!fe)return 'nopanel';
  const out=[];
  fe.querySelectorAll('*').forEach(e=>{
    if(!e.offsetWidth||!e.offsetHeight)return;
    const r=e.getBoundingClientRect();
    const tag=e.tagName;
    if(/INPUT|SELECT/.test(tag)||/filteredit-(rule|condition|value|column|operator|type)/.test(e.className||'')){
      out.push({tag,cls:(e.className||'').toString().slice(0,70),ph:e.placeholder||'',txt:(e.innerText||'').slice(0,60),x:Math.round(r.x),y:Math.round(r.y),w:Math.round(r.width)});
    }
  });
  return out.slice(0,60);
});
console.log(JSON.stringify(ui,null,1).slice(0,8000));
await page.screenshot({path:'/tmp/filtercond.png'});
await browser.close();
