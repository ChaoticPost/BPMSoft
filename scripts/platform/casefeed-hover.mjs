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
const items = await page.evaluate(() => [...document.querySelectorAll('.stage-item')].map(e=>{const r=e.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2,cls:e.className};}));
console.log('items:',JSON.stringify(items));
for(let i=0;i<items.length;i++){
  await page.mouse.move(items[i].x,items[i].y);
  await new Promise(r=>setTimeout(r,1200));
  const tip = await page.evaluate(() => {
    const t=[...document.querySelectorAll('.t-tooltip, [class*=tooltip], .ui-tooltip, [class*=Tooltip]')].filter(e=>e.offsetWidth>0).map(e=>(e.innerText||'').trim()).filter(Boolean);
    return t;
  });
  console.log('hover item',i,items[i].cls,'->',JSON.stringify(tip));
}
// also dump any element with stage names in whole doc near top
const names = await page.evaluate(() => {
  const all=[...document.querySelectorAll('*')].filter(e=>e.offsetWidth>0&&e.children.length<3);
  return all.filter(e=>/^(DRAFT|ON_APPROVAL|PUBLISHED|ARCHIVED|Черновик|На согласовании|Опубликована|Архивная)/.test((e.innerText||'').trim())).map(e=>({cls:(e.className||'').toString().slice(0,90),txt:(e.innerText||'').trim().slice(0,60),vis:e.offsetWidth>0})).slice(0,30);
});
console.log('NAMES:',JSON.stringify(names,null,1));
await browser.close();
