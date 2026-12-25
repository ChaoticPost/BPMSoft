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
await new Promise(r=>setTimeout(r,10000));
const hdr=await page.evaluate(()=>{
  const gc=document.getElementById('ChuPromoCohortStat7386c037SectionGridDataViewContainer');
  if(!gc)return 'nogrid';
  const out=[];
  gc.querySelectorAll('*').forEach(e=>{
    if(!e.offsetWidth||!e.offsetHeight)return;
    const r=e.getBoundingClientRect();
    const txt=(e.innerText||'').trim();
    // header zone = top ~60px of grid container
    if(r.y<gc.getBoundingClientRect().y+80&&txt&&txt.length<60){
      out.push({tag:e.tagName,cls:(e.className||'').toString().slice(0,70),txt,x:Math.round(r.x),y:Math.round(r.y),w:Math.round(r.width)});
    }
  });
  return out.slice(0,50);
});
console.log(JSON.stringify(hdr,null,1).slice(0,6000));
await page.screenshot({path:'/tmp/gridhdr2.png'});
await browser.close();
