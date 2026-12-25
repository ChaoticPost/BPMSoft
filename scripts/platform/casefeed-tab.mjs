import puppeteer from 'puppeteer';
import fs from 'fs';
const [, , stateFile, hash, shotPrefix] = process.argv;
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
await new Promise(r=>setTimeout(r,25000));
// click the Лента tab
await page.evaluate(() => {
  const el=[...document.querySelectorAll('.ts-tabpanel-items li, [class*=tab] li, li, a, span, div')].find(e=>(e.innerText||'').trim()==='Лента'&&e.offsetWidth>0);
  if(el) el.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true}));
});
await new Promise(r=>setTimeout(r,8000));
await page.screenshot({path:shotPrefix+'-lenta.png'});
const res = await page.evaluate(() => {
  const out=[];
  const all=[...document.querySelectorAll('body *')];
  for(const e of all){
    const r=e.getBoundingClientRect();
    if(r.y<150||r.width<2) continue;
    const t=(e.innerText||'').replace(/\s+/g,' ').trim();
    if(!t||t.length>70||e.children.length>4) continue;
    const cls=(e.className||'').toString();
    if(/stage|case|dcm|feed|activity|timeline/i.test(cls+t)) out.push({t:t.slice(0,60),tag:e.tagName,cls:cls.slice(0,90),x:Math.round(r.x),y:Math.round(r.y)});
  }
  return out.slice(0,60);
});
for(const e of res) console.log(JSON.stringify(e));
await browser.close();
