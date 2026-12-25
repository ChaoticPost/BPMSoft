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
// open extended filter panel
let ph=await page.evaluate(()=>{const e=document.getElementById('filteredit');return e?e.offsetHeight:0;});
if(ph<100){
  const pos=await page.evaluate(()=>{const b=document.querySelector('[data-item-marker="filterButton"]');if(!b||!b.offsetWidth)return null;const r=b.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};});
  await page.mouse.click(pos.x,pos.y);await new Promise(r=>setTimeout(r,2500));
  const mi=await page.evaluate(()=>{const items=Array.from(document.querySelectorAll('.menu-wrap li')).filter(li=>li.offsetWidth&&li.offsetHeight);const it=items.find(e=>(e.innerText||'').includes('Добавить условие'));if(!it)return null;const r=it.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};});
  if(mi){await page.mouse.click(mi.x,mi.y);await new Promise(r=>setTimeout(r,6000));}
}
// try clicking each candidate element with real mouse
const candidates=['.filteredit-group-rules-add','.filteredit-group-rules','.filteredit-group-rules-list','#ext-gen1018'];
for(const sel of candidates){
  const c=await page.evaluate((s)=>{const el=document.querySelector(s);if(!el||!el.offsetWidth)return null;el.scrollIntoView({block:'center'});const r=el.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};},sel);
  if(!c){console.log(sel,'notfound');continue;}
  await page.mouse.click(c.x,c.y);
  await new Promise(r=>setTimeout(r,4000));
  const st=await page.evaluate(()=>{
    const list=document.querySelector('.filteredit-group-rules-list');
    return {listKids:list?list.children.length:-1,listHtml:list?list.innerHTML.slice(0,300):'',panelTxt:(document.getElementById('filteredit')||{innerText:''}).innerText.slice(0,300)};
  });
  console.log(sel,'->',JSON.stringify(st).slice(0,500));
  if(st.listKids>0)break;
}
await page.screenshot({path:'/tmp/filtercond5.png'});
await browser.close();
