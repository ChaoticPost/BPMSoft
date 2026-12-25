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
  if(r.request().method()==='POST'){
    let body=''; try{ body=JSON.stringify(await r.json()).slice(0,1500); }catch(e){ body='non-json'; }
    cap.push({url:u.replace(BASE,''),req:(r.request().postData()||'').slice(0,400),res:body});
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
const it=items[idx];
// try mousedown/mouseup/click sequence + double click
await page.mouse.move(it.x,it.y); await new Promise(r=>setTimeout(r,400));
await page.mouse.down(); await new Promise(r=>setTimeout(r,120)); await page.mouse.up();
await new Promise(r=>setTimeout(r,3000));
await page.screenshot({path:shotPrefix+'-after1.png'});
let dlg = await page.evaluate(() => [...document.querySelectorAll('[class*=dialog],[class*=Dialog],.t-popup,[class*=modal]')].filter(e=>e.offsetWidth>0).map(e=>(e.innerText||'').replace(/\s+/g,' ').trim().slice(0,200)).filter(Boolean).slice(0,5));
console.log('after mousedown/up DIALOGS:',JSON.stringify(dlg));
// if a dialog with buttons appeared, click primary
if(dlg.length){
  const btnPos = await page.evaluate(() => {
    const b=[...document.querySelectorAll('[class*=dialog] button, .t-dialog button, [class*=modal] button, .t-popup button')].filter(e=>e.offsetWidth>0);
    if(!b.length) return null; const r=b[b.length-1].getBoundingClientRect(); return {x:r.x+r.width/2,y:r.y+r.height/2,t:(b[b.length-1].innerText||'').trim()};
  });
  console.log('dialog btn:',JSON.stringify(btnPos));
  if(btnPos){await page.mouse.click(btnPos.x,btnPos.y);await new Promise(r=>setTimeout(r,5000));}
}
await page.screenshot({path:shotPrefix+'-after2.png'});
fs.writeFileSync(shotPrefix+'.json',JSON.stringify({calls:cap.slice(-25)},null,1));
for(const c of cap.slice(-12)) console.log('CALL',c.url.slice(-70),'| REQ:',c.req.slice(0,150),'| RES:',c.res.slice(0,200));
await browser.close();
