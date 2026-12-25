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
await new Promise(r=>setTimeout(r,20000));
// enumerate all visible buttons in the section toolbar area with hints/tooltips
const btns=await page.evaluate(()=>{
  const out=[];
  document.querySelectorAll('.t-btn-wrapper, [class*=button], button').forEach(e=>{
    if(!e.offsetWidth||!e.offsetHeight)return;
    const r=e.getBoundingClientRect();
    if(r.top>300)return; // header zone only
    const hint=e.getAttribute('data-qtip')||e.getAttribute('data-tip')||e.title||'';
    const marker=e.getAttribute('markervalue')||'';
    const txt=(e.innerText||'').trim().slice(0,50);
    if(txt||hint||marker) out.push({x:Math.round(r.x),y:Math.round(r.y),txt,hint,marker,cls:(e.className||'').toString().slice(0,70)});
  });
  return out;
});
console.log(JSON.stringify(btns,null,1).slice(0,6000));
await browser.close();
