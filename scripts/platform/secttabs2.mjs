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
const dump=await page.evaluate(()=>{
  const res=[];
  document.querySelectorAll('*').forEach(e=>{
    const cls=(e.className&&e.className.baseVal!==undefined?e.className.baseVal:e.className||'').toString();
    const role=e.getAttribute&&e.getAttribute('role');
    if(/tab/i.test(cls)||role==='tab'||/tab/i.test(e.id||'')){
      const t=(e.innerText||'').trim();
      if(e.offsetWidth>0) res.push({tag:e.tagName,id:e.id||'',cls:cls.slice(0,90),role:role||'',txt:t.replace(/\s+/g,' ').slice(0,70)});
    }
  });
  return res.slice(0,80);
});
console.log('found:',dump.length);
for(const d of dump) console.log(JSON.stringify(d));
await browser.close();
