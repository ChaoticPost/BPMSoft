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
const html = await page.evaluate(() => {
  const ins=[...document.querySelectorAll('input')].filter(e=>e.offsetWidth>0&&e.value==='DRAFT');
  if(!ins.length) return 'NO INPUT';
  let p=ins[0]; let out='';
  for(let i=0;i<5&&p;i++){ out+='\n---LEVEL'+i+'---\n'+p.outerHTML.slice(0,1500); p=p.parentElement; }
  return out;
});
fs.writeFileSync(shotPrefix+'.txt',html);
console.log(html.slice(0,5000));
await browser.close();
