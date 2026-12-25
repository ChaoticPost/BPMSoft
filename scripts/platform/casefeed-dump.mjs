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
const dump = await page.evaluate(() => {
  const stages=[...document.querySelectorAll('.stage-item, .stage-item-blank, .stage-wrapper *')]
    .filter(e=>e.offsetWidth>0)
    .map(e=>{const r=e.getBoundingClientRect();return {
      tag:e.tagName, cls:(e.className||'').toString().slice(0,140),
      txt:(e.innerText||'').replace(/\s+/g,' ').trim().slice(0,100),
      x:Math.round(r.x),y:Math.round(r.y),w:Math.round(r.width),h:Math.round(r.height),
      draggable:e.draggable||null, title:e.title||e.getAttribute('data-content')||''
    };});
  // also look for stage labels/names anywhere
  const labels=[...document.querySelectorAll('*')].filter(e=>e.offsetWidth>0&&e.children.length===0&&/DRAFT|ON_APPROVAL|PUBLISHED|ARCHIVED|Черновик|На согласовании|Опубликована|Архивная/i.test(e.innerText||'')).map(e=>({cls:(e.className||'').toString().slice(0,100),txt:(e.innerText||'').trim().slice(0,60),x:Math.round(e.getBoundingClientRect().x)}));
  return {stages, labels:labels.slice(0,40)};
});
fs.writeFileSync(shotPrefix+'.json',JSON.stringify(dump,null,1));
console.log('STAGES:');
for(const s of dump.stages) console.log(JSON.stringify(s));
console.log('LABELS:');
for(const l of dump.labels) console.log(JSON.stringify(l));
await page.screenshot({path:shotPrefix+'.png'});
await browser.close();
