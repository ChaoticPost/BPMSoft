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
// click add-condition
const c=await page.evaluate(()=>{const el=document.querySelector('.filteredit-group-rules-add');el.scrollIntoView({block:'center'});const r=el.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};});
await page.mouse.click(c.x,c.y);
await new Promise(r=>setTimeout(r,3000));
// inspect modal contents
const modal=await page.evaluate(()=>{
  const m=document.querySelector('.ts-modalbox');
  if(!m)return 'NOMODAL';
  const vis=e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0;};
  const inputs=Array.from(m.querySelectorAll('input,textarea,select,[class*=combo],[class*=edit],[class*=dropdown]')).filter(vis).map(e=>({tag:e.tagName,cls:(e.className||'').toString().slice(0,60),type:e.type||'',ph:e.placeholder||'',id:e.id||'',val:e.value||'',rect:(()=>{const r=e.getBoundingClientRect();return [r.x|0,r.y|0,r.width|0,r.height|0]})()}));
  const labels=Array.from(m.querySelectorAll('label,span,div')).filter(e=>vis(e)&&(e.innerText||'').trim().length<40).map(e=>(e.innerText||'').trim()).filter(Boolean).slice(0,30);
  const btns=Array.from(m.querySelectorAll('[class*=btn],button,a')).filter(vis).map(e=>(e.innerText||'').trim()).filter(Boolean).slice(0,15);
  return {inputs,labels:[...new Set(labels)],btns:[...new Set(btns)],html:m.innerHTML.slice(0,3000)};
});
console.log(JSON.stringify(modal,null,1).slice(0,9000));
await page.screenshot({path:'/tmp/filterstep-modal.png'});
await browser.close();
