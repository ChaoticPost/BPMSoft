import puppeteer from 'puppeteer';
import fs from 'fs';
// args: stateFile hash shotPrefix [tabName] [actions]
const [, , stateFile, hash, shotPrefix, tabName, doActions] = process.argv;
const BASE = 'https://study-mirea389.cloudbpm.ru';
const state = JSON.parse(fs.readFileSync(stateFile, 'utf8'));
const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox','--disable-blink-features=AutomationControlled','--window-size=1600,1000'], defaultViewport:{width:1600,height:1000}});
const page = await browser.newPage();
page.setDefaultTimeout(120000);
await page.setCookie(...state.cookies);
await page.goto(BASE + '/Nui/ViewModule.aspx', { waitUntil: 'domcontentloaded' });
await page.evaluate((entries) => { for (const {name,value} of entries) localStorage.setItem(name,value); }, state.origins[0].localStorage);
await page.reload({ waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => document.body.innerText.length>100, { timeout: 120000 });
await new Promise(r=>setTimeout(r,5000));
await page.evaluate((h)=>{location.hash=h;}, hash);
await new Promise(r=>setTimeout(r,22000));
if(tabName){
  await page.evaluate((t)=>{
    const el=[...document.querySelectorAll('.ts-tabpanel-items li, [class*=tab] li, li')].find(e=>(e.innerText||'').trim()===t);
    if(el) el.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true}));
  }, tabName);
  await page.waitForFunction(() => document.querySelector('.dashboard-container-item') || document.querySelector('.ts-grid') || document.body.innerText.includes('Виз'), {timeout:30000}).catch(()=>{});
  await new Promise(r=>setTimeout(r,5000));
}
await page.screenshot({path:shotPrefix+'-card.png'});
if(doActions==='actions'){
  const pos = await page.evaluate(() => {
    const els=[...document.querySelectorAll('*')].filter(e=>{const t=(e.innerText||'').trim();return t==='Действия'&&e.children.length<4&&e.offsetWidth>0;});
    if(!els.length) return null;
    const el=els[els.length-1]; const r=el.getBoundingClientRect(); return {x:r.x+r.width/2,y:r.y+r.height/2};
  });
  if(pos){ await page.mouse.click(pos.x,pos.y); await new Promise(r=>setTimeout(r,3000)); }
  await page.screenshot({path:shotPrefix+'-actions.png'});
  const dump=await page.evaluate(()=>({text:(document.body.innerText||'').replace(/\s+/g,' ').slice(0,4000)}));
  fs.writeFileSync(shotPrefix+'-actions.json',JSON.stringify(dump,null,1));
  console.log('ACTIONS TEXT:',dump.text.slice(0,1200));
}
const dump=await page.evaluate(()=>({url:location.href,text:(document.body.innerText||'').replace(/\s+/g,' ').slice(0,5000)}));
fs.writeFileSync(shotPrefix+'.json',JSON.stringify(dump,null,1));
console.log('TEXT:',dump.text.slice(0,1800));
await browser.close();
