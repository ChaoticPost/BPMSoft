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
await page.evaluate(() => {
  const el=[...document.querySelectorAll('.ts-tabpanel-items li')].find(e=>(e.innerText||'').trim()==='Визы');
  if(el) el.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true}));
});
await page.waitForFunction(() => document.querySelector('.dashboard-container-item'), {timeout:60000}).catch(()=>{});
await new Promise(r=>setTimeout(r,3000));
const item = await page.evaluate(() => {
  const el=document.querySelector('.dashboard-container-item');
  if(!el) return null; const r=el.getBoundingClientRect(); return {x:r.x+r.width/2,y:r.y+r.height/2};
});
if(item) await page.mouse.click(item.x,item.y);
await new Promise(r=>setTimeout(r,9000));
await page.screenshot({path:shotPrefix+'.png'});
const dump=await page.evaluate(()=>{
  const fields=[...document.querySelectorAll('input,textarea,[contenteditable=true],select')].map(e=>({tag:e.tagName,type:e.type||'',id:e.id||'',name:e.name||'',ph:e.placeholder||'',cls:(e.className||'').toString().slice(0,80),val:(e.value||'').slice(0,60),vis:e.offsetWidth>0})).filter(f=>f.vis);
  const btns=[...document.querySelectorAll('*')].filter(e=>{const t=(e.innerText||'').trim();return (t==='Утвердить'||t==='Отклонить')&&e.children.length<4&&e.offsetWidth>0;}).map(e=>{const r=e.getBoundingClientRect();return {t:(e.innerText||'').trim(),x:r.x+r.width/2,y:r.y+r.height/2,tag:e.tagName,cls:(e.className||'').toString().slice(0,100)}});
  return {url:location.href,text:(document.body.innerText||'').replace(/\s+/g,' ').slice(0,4000),fields,btns};
});
fs.writeFileSync(shotPrefix+'.json',JSON.stringify(dump,null,1));
console.log(JSON.stringify({btns:dump.btns,fields:dump.fields.slice(0,30)},null,1));
console.log('TEXT:',dump.text.slice(0,2000));
await browser.close();
