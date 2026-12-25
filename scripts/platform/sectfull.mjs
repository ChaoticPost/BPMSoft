import puppeteer from 'puppeteer';
import fs from 'fs';
const [, , stateFile, sectionSchema] = process.argv;
const BASE='https://study-mirea389.cloudbpm.ru';
const state=JSON.parse(fs.readFileSync(stateFile,'utf8'));
const browser=await puppeteer.launch({headless:true,args:['--no-sandbox','--disable-blink-features=AutomationControlled'],defaultViewport:{width:1600,height:1000}});
const page=await browser.newPage(); page.setDefaultTimeout(150000);
await page.setCookie(...state.cookies);
await page.goto(BASE+'/Nui/ViewModule.aspx',{waitUntil:'domcontentloaded'});
await page.evaluate((e)=>{for(const {name,value} of e) localStorage.setItem(name,value)},state.origins[0].localStorage);
await page.reload({waitUntil:'domcontentloaded'});
await page.waitForFunction(()=>document.body.innerText.length>200,{timeout:150000});
await new Promise(r=>setTimeout(r,4000));
await page.evaluate((h)=>{location.hash=`#SectionModuleV2/${h}`},sectionSchema);
await new Promise(r=>setTimeout(r,22000));
// dump every element between header and grid: all elements with short text in content area
const dump=await page.evaluate(()=>{
  const center=document.querySelector('#centerPanelContainer')||document.body;
  const res=[];
  const walk=(e,depth)=>{
    if(depth>8||res.length>200)return;
    const t=(e.innerText||'').trim();
    const cls=(e.className||'').toString();
    if(e.children.length===0&&t&&t.length<60) res.push({d:depth,tag:e.tagName,cls:cls.slice(0,70),txt:t.slice(0,55)});
    for(const c of e.children) walk(c,depth+1);
  };
  walk(center,0);
  return res;
});
for(const d of dump.slice(0,120)) console.log(' '.repeat(d.d)+d.tag+' '+d.cls+' | '+d.txt);
await browser.close();
