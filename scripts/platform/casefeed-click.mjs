import puppeteer from 'puppeteer';
import fs from 'fs';
const [, , stateFile, hash, shotPrefix, idxArg] = process.argv;
const idx = parseInt(idxArg||'1',10);
const BASE = 'https://study-mirea389.cloudbpm.ru';
const state = JSON.parse(fs.readFileSync(stateFile, 'utf8'));
const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox','--disable-blink-features=AutomationControlled','--window-size=1600,1000'], defaultViewport:{width:1600,height:1000}});
const page = await browser.newPage();
page.setDefaultTimeout(120000);
const responses=[];
page.on('response', r => { const u=r.url(); if(/DataService|Service|Case|Stage|Entity/i.test(u)&&r.request().method()==='POST') responses.push({url:u.slice(0,140),status:r.status()}); });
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
if(!items[idx]){console.log('no item',idx);await browser.close();process.exit(1);}
// real mouse click on the stage item
await page.mouse.click(items[idx].x, items[idx].y);
await new Promise(r=>setTimeout(r,6000));
await page.screenshot({path:shotPrefix+'-afterclick.png'});
// check for dialogs
const dlg = await page.evaluate(() => {
  const d=[...document.querySelectorAll('.t-dialog, .modal, [class*=dialog], [class*=Dialog], .t-popup')].filter(e=>e.offsetWidth>0).map(e=>(e.innerText||'').replace(/\s+/g,' ').trim().slice(0,300)).filter(Boolean);
  return d.slice(0,5);
});
console.log('DIALOGS:',JSON.stringify(dlg));
console.log('POSTS:',JSON.stringify(responses.slice(-15)));
const st = await page.evaluate(()=>({hash:location.hash,text:(document.body.innerText||'').replace(/\s+/g,' ').slice(0,800)}));
fs.writeFileSync(shotPrefix+'.json',JSON.stringify({dialogs:dlg,posts:responses,state:st},null,1));
console.log('STATE:',st.text.slice(0,400));
await browser.close();
