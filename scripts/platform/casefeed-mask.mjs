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
await new Promise(r=>setTimeout(r,30000));
const res = await page.evaluate(() => {
  const mask=document.getElementById('DcmActionsDashboardMask');
  const cont=document.getElementById('DcmActionsDashboardContainer');
  const wrap=document.getElementById('SectionActionsDashboardActionsControlContainer-wrap');
  const info=(e)=>e?{id:e.id,cls:(e.className||'').toString().slice(0,80),style:e.getAttribute('style')||'',pe:getComputedStyle(e).pointerEvents,disp:getComputedStyle(e).display,op:getComputedStyle(e).opacity,z:getComputedStyle(e).zIndex,rect:(()=>{const r=e.getBoundingClientRect();return {x:Math.round(r.x),y:Math.round(r.y),w:Math.round(r.width),h:Math.round(r.height)};})()}:null;
  return {mask:info(mask),cont:info(cont),wrap:info(wrap),
    itemPE:(()=>{const i=document.querySelector('.stage-item');return i?getComputedStyle(i).pointerEvents:null;})(),
    itemParentPE:(()=>{const i=document.querySelector('.stage-item');return i?getComputedStyle(i.parentElement).pointerEvents:null;})()};
});
console.log(JSON.stringify(res,null,1));
await browser.close();
