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
const res = await page.evaluate(() => {
  // find elements whose own text (not descendants') is a stage name
  const names=['DRAFT','ON_APPROVAL','PUBLISHED','ARCHIVED'];
  const out=[];
  const all=[...document.querySelectorAll('body *')];
  for(const e of all){
    if(!e.offsetWidth) continue;
    const own=[...e.childNodes].filter(n=>n.nodeType===3).map(n=>n.textContent.trim()).join('');
    const t=(e.innerText||'').replace(/\s+/g,' ').trim();
    if(names.includes(t)||names.includes(own.trim())){
      const r=e.getBoundingClientRect();
      out.push({txt:t.slice(0,50),own:own.trim().slice(0,50),tag:e.tagName,cls:(e.className||'').toString().slice(0,110),x:Math.round(r.x),y:Math.round(r.y),w:Math.round(r.width),h:Math.round(r.height),kids:e.children.length});
    }
  }
  return out;
});
console.log(JSON.stringify(res,null,1));
await browser.close();
