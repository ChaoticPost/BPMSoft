import puppeteer from 'puppeteer';
import fs from 'fs';
const state = JSON.parse(fs.readFileSync('/tmp/bpmsoft-supervisor.state.json','utf8'));
const BASE='https://study-mirea389.cloudbpm.ru';
const browser=await puppeteer.launch({headless:true,args:['--no-sandbox','--disable-blink-features=AutomationControlled','--window-size=1600,1400'],defaultViewport:{width:1600,height:1400}});
const page=await browser.newPage(); page.setDefaultTimeout(120000);
await page.setCookie(...state.cookies);
await page.goto(BASE+'/Nui/ViewModule.aspx',{waitUntil:'domcontentloaded'});
await page.evaluate((e)=>{for(const {name,value} of e)localStorage.setItem(name,value)},state.origins[0].localStorage);
await page.reload({waitUntil:'domcontentloaded'});
await page.waitForFunction(()=>document.body.innerText.length>200,{timeout:120000});
await new Promise(r=>setTimeout(r,5000));
await page.evaluate(()=>{location.hash='#SectionModuleV2/ChuPromoCohortStat7386c037Section'});
await new Promise(r=>setTimeout(r,15000));
// click SeparateModeViewOptionsButton
const r=await page.evaluate(()=>{
  const b=document.querySelector('[data-item-marker="SeparateModeViewOptionsButton"]');
  if(!b)return 'nobtn';
  b.dispatchEvent(new MouseEvent('click',{bubbles:true}));
  return 'clicked';
});
console.log('viewopts:',r);
await new Promise(r=>setTimeout(r,2500));
const menu=await page.evaluate(()=>{
  const items=Array.from(document.querySelectorAll('[class*=popup] *,[class*=menu] *,[class*=dropdown] *,.t-btn-menuWrap *')).filter(e=>e.offsetWidth>0&&(e.innerText||'').trim());
  const seen=new Set();const out=[];
  for(const e of items){const t=(e.innerText||'').trim();if(t.length<100&&!seen.has(t)){seen.add(t);out.push(e.tagName+'.'+(e.className||'').toString().slice(0,40)+'::'+t);}}
  return out.slice(0,40);
});
console.log(JSON.stringify(menu,null,1));
await page.screenshot({path:'/tmp/viewopts.png'});
await browser.close();
