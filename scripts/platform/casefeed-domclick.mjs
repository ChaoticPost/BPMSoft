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
page.on('request', r => { const u=r.url(); if(r.method()==='POST') cap.push({url:u.replace(BASE,''),req:(r.postData()||'').slice(0,400)}); });
await page.setCookie(...state.cookies);
await page.goto(BASE + '/Nui/ViewModule.aspx', { waitUntil: 'domcontentloaded' });
await page.evaluate((entries) => { for (const {name,value} of entries) localStorage.setItem(name,value); }, state.origins[0].localStorage);
await page.reload({ waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => document.body.innerText.length>100, { timeout: 120000 });
await new Promise(r=>setTimeout(r,5000));
await page.evaluate((h)=>{location.hash=h;}, hash);
await new Promise(r=>setTimeout(r,25000));
cap.length=0;
// dispatch full pointer/mouse event sequence directly on element idx
const r = await page.evaluate((i) => {
  const items=[...document.querySelectorAll('.stage-item')];
  const el=items[i]; if(!el) return 'no el';
  const rect=el.getBoundingClientRect();
  const opts={bubbles:true,cancelable:true,view:window,clientX:rect.x+rect.width/2,clientY:rect.y+rect.height/2,button:0,pointerId:1,pointerType:'mouse',isPrimary:true};
  el.dispatchEvent(new PointerEvent('pointerover',opts));
  el.dispatchEvent(new PointerEvent('pointerdown',opts));
  el.dispatchEvent(new MouseEvent('mousedown',opts));
  el.dispatchEvent(new PointerEvent('pointerup',opts));
  el.dispatchEvent(new MouseEvent('mouseup',opts));
  el.dispatchEvent(new MouseEvent('click',opts));
  return {cls:el.className,rect:{x:rect.x,y:rect.y,w:rect.width,h:rect.height}};
}, idx);
console.log('dispatched on:',JSON.stringify(r));
await new Promise(r=>setTimeout(r,6000));
await page.screenshot({path:shotPrefix+'.png'});
// dump any popup/menu that appeared anywhere
const pop = await page.evaluate(() => {
  const sels=['.t-popup','.t-menu','.dropdown-menu','[class*=popup]','[class*=Popup]','[class*=menu]','[class*=Menu]','[class*=overlay]','[class*=Overlay]'];
  const out=[];
  for(const s of sels){ for(const e of document.querySelectorAll(s)){ if(e.offsetWidth>0){ const t=(e.innerText||'').replace(/\s+/g,' ').trim(); if(t&&t.length<300) out.push({sel:s,t:t.slice(0,200)}); } } }
  return out.slice(0,15);
});
console.log('POPS:',JSON.stringify(pop));
fs.writeFileSync(shotPrefix+'.json',JSON.stringify({pop,calls:cap.slice(-20)},null,1));
for(const c of cap.slice(-10)) console.log('CALL',c.url.slice(-70),'|',c.req.slice(0,180));
await browser.close();
