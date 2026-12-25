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
// find and click Лента tab via real mouse
const tabPos = await page.evaluate(() => {
  const els=[...document.querySelectorAll('*')].filter(e=>{const t=(e.innerText||'').trim();return t==='Лента'&&e.offsetWidth>0&&e.children.length<3;});
  if(!els.length) return null; const r=els[els.length-1].getBoundingClientRect(); return {x:r.x+r.width/2,y:r.y+r.height/2,cls:(els[els.length-1].className||'').toString().slice(0,80)};
});
console.log('tab:',JSON.stringify(tabPos));
if(tabPos){await page.mouse.click(tabPos.x,tabPos.y);await new Promise(r=>setTimeout(r,9000));}
await page.screenshot({path:shotPrefix+'.png'});
const txt = await page.evaluate(() => (document.body.innerText||'').replace(/\s+/g,' '));
fs.writeFileSync(shotPrefix+'.txt',txt);
console.log('TEXT len',txt.length);
console.log(txt.slice(0,3000));
await browser.close();
