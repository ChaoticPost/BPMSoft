import puppeteer from 'puppeteer';
import fs from 'fs';
const [, , stateFile, hash, shotPrefix, idxArg] = process.argv;
const idx = parseInt(idxArg||'1',10);
const BASE = 'https://study-mirea389.cloudbpm.ru';
const state = JSON.parse(fs.readFileSync(stateFile, 'utf8'));
const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox','--disable-blink-features=AutomationControlled','--window-size=1600,1000'], defaultViewport:{width:1600,height:1000}});
const page = await browser.newPage();
page.setDefaultTimeout(120000);
const cap=[];
page.on('response', async r => {
  const u=r.url();
  if(/DcmService|DcmSchema|Stage|Case/i.test(u)){
    let b=''; try{ b=JSON.stringify(await r.json()).slice(0,3000); }catch(e){ b='non-json'; }
    cap.push({url:u.replace(BASE,''),res:b});
  }
});
await page.setCookie(...state.cookies);
await page.goto(BASE + '/Nui/ViewModule.aspx', { waitUntil: 'domcontentloaded' });
await page.evaluate((entries) => { for (const {name,value} of entries) localStorage.setItem(name,value); }, state.origins[0].localStorage);
await page.reload({ waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => document.body.innerText.length>100, { timeout: 120000 });
await new Promise(r=>setTimeout(r,5000));
await page.evaluate((h)=>{location.hash=h;}, hash);
await new Promise(r=>setTimeout(r,25000));
cap.length=0;
const items = await page.evaluate(() => [...document.querySelectorAll('.stage-item')].map(e=>{const r=e.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2,cls:e.className};}));
console.log('items:',JSON.stringify(items));
await page.mouse.click(items[idx].x, items[idx].y);
await new Promise(r=>setTimeout(r,8000));
await page.screenshot({path:shotPrefix+'.png'});
fs.writeFileSync(shotPrefix+'.json',JSON.stringify(cap,null,1));
for(const c of cap) console.log('===',c.url,'\n',c.res.slice(0,2000));
await browser.close();
