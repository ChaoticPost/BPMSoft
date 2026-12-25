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
  if(r.request().method()==='POST' && /Dcm|Stage|Case|EntityData|Update/i.test(u)){
    let body=''; try{ body=JSON.stringify(await r.json()).slice(0,2500); }catch(e){ body='non-json'; }
    cap.push({url:u.replace(BASE,''),req:(r.request().postData()||'').slice(0,600),res:body});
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
cap.length=0; // only post-click traffic
const items = await page.evaluate(() => [...document.querySelectorAll('.stage-item')].map(e=>{const r=e.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2,cls:e.className};}));
console.log('items:',JSON.stringify(items));
await page.mouse.click(items[idx].x, items[idx].y);
await new Promise(r=>setTimeout(r,8000));
await page.screenshot({path:shotPrefix+'.png'});
// dialogs/toasts
const dlg = await page.evaluate(() => [...document.querySelectorAll('.t-dialog,[class*=dialog],[class*=Dialog],.t-popup,[class*=toast],[class*=Toast],[class*=notification]')].filter(e=>e.offsetWidth>0).map(e=>(e.innerText||'').replace(/\s+/g,' ').trim().slice(0,300)).filter(Boolean).slice(0,6));
console.log('DIALOGS:',JSON.stringify(dlg));
fs.writeFileSync(shotPrefix+'.json',JSON.stringify({dialogs:dlg,calls:cap},null,1));
for(const c of cap) console.log('CALL',c.url,'\n REQ:',c.req.slice(0,300),'\n RES:',c.res.slice(0,1200),'\n---');
await browser.close();
