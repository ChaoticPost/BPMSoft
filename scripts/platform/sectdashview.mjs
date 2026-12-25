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
// find view button: elements with view-images-class or marker
const viewBtns=await page.evaluate(()=>{
  const els=Array.from(document.querySelectorAll('[class*=view-images],[markervalue*=View],[class*=ViewButton],[id*=view]'));
  return els.filter(e=>e.offsetWidth>0).map(e=>({tag:e.tagName,cls:(e.className||'').toString().slice(0,100),marker:e.getAttribute('markervalue'),txt:(e.innerText||'').slice(0,40),title:e.title||e.getAttribute('data-qtip')||''})).slice(0,20);
});
console.log('VIEWBTNS',JSON.stringify(viewBtns,null,1).slice(0,3000));
await browser.close();
