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
  const pts=[[677,152],[909,152],[1145,152],[1385,152]];
  return pts.map(([x,y])=>{
    const el=document.elementFromPoint(x,y);
    const chain=[]; let n=el;
    for(let i=0;i<6&&n;i++){chain.push(n.tagName+'.'+(n.className||'').toString().slice(0,50));n=n.parentElement;}
    return {x,y,hit:el?(el.tagName+'.'+(el.className||'').toString().slice(0,60)):null,chain};
  });
});
console.log(JSON.stringify(res,null,1));
await browser.close();
