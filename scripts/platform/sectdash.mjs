// Open a section page and dump dashboard-related tabs/widgets; optionally click a dashboard tab.
// usage: node sectdash.mjs <state> <sectionSchema> <dashCaption|-> <shotPrefix> [waitSec]
import puppeteer from 'puppeteer';
import fs from 'fs';
const [, , stateFile, sectionSchema, dashCaption, shotPrefix, waitSec='25'] = process.argv;
const BASE='https://study-mirea389.cloudbpm.ru';
const state=JSON.parse(fs.readFileSync(stateFile,'utf8'));
const browser=await puppeteer.launch({headless:true,args:['--no-sandbox','--disable-blink-features=AutomationControlled'],defaultViewport:{width:1600,height:1000}});
const page=await browser.newPage(); page.setDefaultTimeout(150000);
const posts=[];
page.on('request',r=>{if(r.method()==='POST'&&/DataService|ServiceModel|rest\//.test(r.url())){try{posts.push({url:r.url().slice(0,140)});}catch{}}});
await page.setCookie(...state.cookies);
await page.goto(BASE+'/Nui/ViewModule.aspx',{waitUntil:'domcontentloaded'});
await page.evaluate((e)=>{for(const {name,value} of e) localStorage.setItem(name,value)},state.origins[0].localStorage);
await page.reload({waitUntil:'domcontentloaded'});
await page.waitForFunction(()=>document.body.innerText.length>200,{timeout:150000});
await new Promise(r=>setTimeout(r,4000));
await page.evaluate((h)=>{location.hash=`#SectionModuleV2/${h}`},sectionSchema);
await new Promise(r=>setTimeout(r,15000));
// dump candidate dashboard tabs
const dump1=await page.evaluate(()=>{
  const cands=[...document.querySelectorAll('li.ts-box-sizing,[class*=tab],[class*=Tab],[data-item-marker]')]
    .filter(e=>e.offsetWidth>0&&(e.innerText||'').trim())
    .map(e=>({cls:(e.className||'').toString().slice(0,60),marker:e.getAttribute('data-item-marker'),txt:(e.innerText||'').trim().replace(/\s+/g,' ').slice(0,90)}));
  return cands.slice(0,80);
});
console.log('TABS:',JSON.stringify(dump1.filter(t=>/ProfIT|дашборд|Дашборд|R-\d|PR13/i.test(t.txt+t.marker)),null,1));
fs.writeFileSync(shotPrefix+'-tabs.json',JSON.stringify(dump1,null,1));
await page.screenshot({path:shotPrefix+'-section.png'});
// if a dashboard caption given, click it
if(dashCaption && dashCaption!=='-'){
  const clicked=await page.evaluate((txt)=>{
    const els=[...document.querySelectorAll('li.ts-box-sizing,[class*=tab] *,[data-item-marker]')];
    const el=els.find(e=>e.offsetWidth>0&&(e.innerText||'').trim()===txt);
    if(!el) return {found:false};
    (el.closest('li')||el).dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true}));
    return {found:true,cls:(el.className||'').toString().slice(0,60)};
  },dashCaption);
  console.log('DASH CLICK:',JSON.stringify(clicked));
  await new Promise(r=>setTimeout(r,parseInt(waitSec)*1000));
  await page.evaluate(async()=>{const el=document.scrollingElement||document.documentElement;for(let y=0;y<=el.scrollHeight;y+=600){el.scrollTop=y;await new Promise(r=>setTimeout(r,200));}el.scrollTop=0;});
  await new Promise(r=>setTimeout(r,4000));
  await page.screenshot({path:shotPrefix+'.png'});
  await page.screenshot({path:shotPrefix+'-full.png',fullPage:true});
  const txt=await page.evaluate(()=>(document.body.innerText||'').replace(/\s+/g,' ').slice(0,3000));
  console.log('PAGE TEXT:',txt.slice(0,1200));
}
fs.writeFileSync(shotPrefix+'-posts.json',JSON.stringify(posts.slice(-60),null,1));
await browser.close();
