// Try opening a dashboard via different hash routes.
// usage: node dashurl.mjs <state> <dashId> <shotPrefix>
import puppeteer from 'puppeteer';
import fs from 'fs';
const [, , stateFile, dashId, shotPrefix] = process.argv;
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
const hashes=[
 `#DashboardModule/${dashId}`,
 `#DashboardsModule/${dashId}`,
 `#DashboardsModule?dashboardId=${dashId}`,
 `#SectionModuleV2/DashboardSection/${dashId}`,
];
for(const h of hashes){
  await page.evaluate((hh)=>{location.hash=hh},h);
  await new Promise(r=>setTimeout(r,9000));
  const txt=await page.evaluate(()=>(document.body.innerText||'').replace(/\s+/g,' '));
  const hit=/Активация когорт|Данные на|R-3\.|R-4\.|Статусы и выдача|Контроль данных/.test(txt);
  console.log(h,'-> hit:',hit,'| len:',txt.length,'|',txt.slice(txt.indexOf('1.9.0'),txt.indexOf('1.9.0')+200));
  if(hit){ await page.screenshot({path:shotPrefix+'.png'}); await page.screenshot({path:shotPrefix+'-full.png',fullPage:true}); console.log('SAVED for',h); break; }
}
await browser.close();
