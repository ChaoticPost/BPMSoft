import puppeteer from 'puppeteer';
import fs from 'fs';
const [, , stateFile] = process.argv;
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
await page.evaluate(()=>{location.hash='#DashboardsModule'});
await page.waitForFunction(()=>document.body.innerText.includes('Дашборд'),{timeout:120000});
await new Promise(r=>setTimeout(r,9000));
// dump structure: all elements with dashboard-ish classes/markers in main content area
const info=await page.evaluate(()=>{
  const out={groups:[],tabs:[],dashLinks:[]};
  // group headers / selectors
  document.querySelectorAll('[class*=group],[class*=Group],[class*=folder],[class*=Folder],[class*=section],[class*=Section]').forEach(e=>{
    const t=(e.innerText||'').trim(); if(t&&t.length<60&&e.offsetWidth>0) out.groups.push({cls:(e.className||'').toString().slice(0,70),txt:t.slice(0,50)});
  });
  // all clickable-ish items containing 'ProfIT' or 'дашборд'
  document.querySelectorAll('*').forEach(e=>{
    const t=(e.innerText||'').trim();
    if(e.offsetWidth>0&&e.children.length<=2&&/ProfIT|дашборд/i.test(t)&&t.length<100)
      out.dashLinks.push({tag:e.tagName,cls:(e.className||'').toString().slice(0,70),txt:t.slice(0,80)});
  });
  return out;
});
fs.writeFileSync('/tmp/p13-dashmod-structure.json',JSON.stringify(info,null,1));
console.log('groups:',info.groups.length,'links:',info.dashLinks.length);
for(const g of info.groups.slice(0,30)) console.log('G:',JSON.stringify(g));
for(const l of info.dashLinks.slice(0,40)) console.log('L:',JSON.stringify(l));
await page.screenshot({path:'/tmp/p13-dashmod-full.png',fullPage:true});
await browser.close();
