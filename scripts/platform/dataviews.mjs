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
const out=await page.evaluate(()=>{
  const res={dataviewsContainer:[],sectionViews:[],analyticsEls:[],hash:location.hash};
  document.querySelectorAll('[id*=DataView],[class*=data-view],[class*=DataView],[id*=dataview]').forEach(e=>{
    res.dataviewsContainer.push({id:e.id,cls:(e.className||'').toString().slice(0,80),vis:!!e.offsetWidth,txt:(e.innerText||'').slice(0,60)});
  });
  document.querySelectorAll('[class*=section-view],[class*=SectionView],[data-view-name]').forEach(e=>{
    res.sectionViews.push({cls:(e.className||'').toString().slice(0,80),name:e.getAttribute('data-view-name'),vis:!!e.offsetWidth});
  });
  document.querySelectorAll('[id*=Analytics],[class*=analytics],[class*=Analytics]').forEach(e=>{
    res.analyticsEls.push({id:e.id,cls:(e.className||'').toString().slice(0,80),vis:!!e.offsetWidth&&!!e.offsetHeight});
  });
  return res;
});
console.log(JSON.stringify(out,null,1).slice(0,5000));
await browser.close();
