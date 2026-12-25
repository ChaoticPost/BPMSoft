import puppeteer from 'puppeteer';
import fs from 'fs';
const [, , stateFile, dashId] = process.argv;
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
 `#DashboardModuleV2/${dashId}`,
 `#DashboardsModule/Dashboard/${dashId}`,
 `#DashboardsModule?selected=${dashId}`,
 `#SectionModuleV2/Dashboard/${dashId}`,
];
for(const h of hashes){
  await page.evaluate((hh)=>{location.hash=hh},h);
  await new Promise(r=>setTimeout(r,14000));
  const txt=await page.evaluate(()=>(document.body.innerText||'').replace(/\s+/g,' '));
  const markers=await page.evaluate(()=>[...document.querySelectorAll('[data-item-marker]')].map(e=>e.getAttribute('data-item-marker')).filter(m=>/Dashboard|Chart|Widget/i.test(m||'')).slice(0,15));
  const hit=/Данные на|R-3\.|R-4\.|Получатели|Активация когорт/.test(txt);
  console.log('\n###',h,'| hit:',hit,'| len:',txt.length);
  console.log('markers:',JSON.stringify(markers));
  console.log('tail:',txt.slice(-400));
  if(hit||markers.length){ await page.screenshot({path:`/tmp/p13route-${hashes.indexOf(h)}.png`,fullPage:true}); }
}
await browser.close();
