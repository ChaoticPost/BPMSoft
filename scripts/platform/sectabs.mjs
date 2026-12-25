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
await new Promise(r=>setTimeout(r,20000));
const dump=await page.evaluate(()=>{
  const res={tabEls:[],dashContainers:[],allTabs:[]};
  document.querySelectorAll('[class*=tab],[class*=Tab]').forEach(e=>{
    const t=(e.innerText||'').trim();
    if(e.offsetWidth>0&&t&&t.length<120) res.allTabs.push({cls:(e.className||'').toString().slice(0,90),txt:t.replace(/\s+/g,' ').slice(0,100)});
  });
  document.querySelectorAll('[class*=dashboard],[class*=Dashboard],[class*=chart],[class*=Chart],[class*=widget],[class*=Widget]').forEach(e=>{
    if(e.offsetWidth>0) res.dashContainers.push({cls:(e.className||'').toString().slice(0,90),id:e.id||'',txt:(e.innerText||'').trim().slice(0,60)});
  });
  return res;
});
fs.writeFileSync('/tmp/p13-sectabs.json',JSON.stringify(dump,null,1));
console.log('tabEls:',dump.allTabs.length,'dashContainers:',dump.dashContainers.length);
for(const t of dump.allTabs.slice(0,40)) console.log('T:',JSON.stringify(t));
for(const d of dump.dashContainers.slice(0,20)) console.log('D:',JSON.stringify(d));
await page.screenshot({path:'/tmp/p13-sectabs.png'});
await browser.close();
