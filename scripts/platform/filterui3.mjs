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
// click via real mouse on filter button center
const pos=await page.evaluate(()=>{const b=document.querySelector('[data-item-marker="filterButton"]');const r=b.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};});
await page.mouse.click(pos.x,pos.y);
await new Promise(r=>setTimeout(r,3000));
const menu=await page.evaluate(()=>{
  const out=[];
  document.querySelectorAll('.t-menu, [class*=menu-wrap], [class*=dropdown], [class*=popup] li, .x-menu').forEach(e=>{
    if(!e.offsetWidth||!e.offsetHeight)return;
    const r=e.getBoundingClientRect();
    const txt=(e.innerText||'').trim();
    if(txt)out.push({cls:(e.className||'').toString().slice(0,60),x:Math.round(r.x),y:Math.round(r.y),txt:txt.slice(0,200)});
  });
  return out.slice(0,20);
});
console.log(JSON.stringify(menu,null,1).slice(0,5000));
await page.screenshot({path:'/tmp/filtermenu.png'});
await browser.close();
