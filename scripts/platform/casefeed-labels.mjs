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
// hover each stage item and capture tooltip/title + dump surrounding DOM
const res = await page.evaluate(async () => {
  const items=[...document.querySelectorAll('.stage-item')];
  const out=[];
  for(const it of items){
    const r=it.getBoundingClientRect();
    // look at parent chain for labels
    let p=it.parentElement, chain=[];
    for(let i=0;i<4&&p;i++){chain.push({cls:(p.className||'').toString().slice(0,80),id:p.id||'',kids:p.children.length});p=p.parentElement;}
    out.push({cls:it.className,x:Math.round(r.x+r.width/2),y:Math.round(r.y+r.height/2),chain});
  }
  // find any element containing stage names near the wrapper
  const wrap=document.querySelector('.stage-wrapper');
  const zone=wrap?wrap.closest('div[class]'):null;
  let containerHTML='';
  if(zone){let c=zone;for(let i=0;i<3&&c.parentElement;i++)c=c.parentElement;containerHTML=c.outerHTML.slice(0,12000);}
  return {items:out, containerHTML};
});
fs.writeFileSync(shotPrefix+'.json',JSON.stringify(res,null,1));
console.log(JSON.stringify(res.items,null,1));
fs.writeFileSync(shotPrefix+'.html',res.containerHTML);
console.log('HTML saved, len',res.containerHTML.length);
await browser.close();
