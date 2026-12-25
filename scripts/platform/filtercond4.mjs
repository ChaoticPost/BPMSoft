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
// open filteredit panel via filterButton menu
let ph=await page.evaluate(()=>{const e=document.getElementById('filteredit');return e?e.offsetHeight:0;});
if(ph<100){
  const pos=await page.evaluate(()=>{const b=document.querySelector('[data-item-marker="filterButton"]');if(!b||!b.offsetWidth)return null;const r=b.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};});
  await page.mouse.click(pos.x,pos.y);await new Promise(r=>setTimeout(r,2500));
  const mi=await page.evaluate(()=>{const items=Array.from(document.querySelectorAll('.menu-wrap li')).filter(li=>li.offsetWidth&&li.offsetHeight);const it=items.find(e=>(e.innerText||'').includes('Добавить условие'));if(!it)return null;const r=it.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};});
  if(mi){await page.mouse.click(mi.x,mi.y);await new Promise(r=>setTimeout(r,6000));}
}
// fresh coords, real click, then check for rule rows (filteredit-rule / selects)
for(let attempt=0;attempt<3;attempt++){
  const c=await page.evaluate(()=>{
    const el=document.querySelector('.filteredit-group-rules-add');
    if(!el||!el.offsetWidth)return null;
    el.scrollIntoView({block:'center'});
    const r=el.getBoundingClientRect();
    return {x:r.x+r.width/2,y:r.y+r.height/2};
  });
  if(!c){console.log('no add el');break;}
  await page.mouse.click(c.x,c.y);
  await new Promise(r=>setTimeout(r,5000));
  const st=await page.evaluate(()=>{
    const fe=document.getElementById('filteredit');
    const rules=fe?fe.querySelectorAll('.filteredit-rule, [class*=rule]').length:0;
    const sels=fe?fe.querySelectorAll('select, .x-form-field, [class*=combo], input').length:0;
    return {txt:fe?fe.innerText.slice(0,400):'',rules,sels};
  });
  console.log('attempt',attempt,JSON.stringify(st).slice(0,600));
  if(st.rules>0||st.sels>2)break;
}
await page.screenshot({path:'/tmp/filtercond4.png'});
await browser.close();
