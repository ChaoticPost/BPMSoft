import puppeteer from 'puppeteer';
import fs from 'fs';
const state = JSON.parse(fs.readFileSync('/tmp/bpmsoft-supervisor.state.json','utf8'));
const BASE='https://study-mirea389.cloudbpm.ru';
const browser=await puppeteer.launch({headless:true,args:['--no-sandbox','--disable-blink-features=AutomationControlled','--window-size=1600,1000'],defaultViewport:{width:1600,height:1000}});
const page=await browser.newPage(); page.setDefaultTimeout(120000);
await page.setCookie(...state.cookies);
await page.goto(BASE+'/Nui/ViewModule.aspx',{waitUntil:'domcontentloaded'});
await page.evaluate((e)=>{for(const {name,value} of e)localStorage.setItem(name,value)},state.origins[0].localStorage);
await page.reload({waitUntil:'domcontentloaded'});
await page.waitForFunction(()=>document.body.innerText.length>200,{timeout:120000});
await new Promise(r=>setTimeout(r,5000));
// click "Итоги" in left nav
const res=await page.evaluate(()=>{
  const els=Array.from(document.querySelectorAll('a,li,div,span'));
  const el=els.find(e=>(e.innerText||'').trim()==='Итоги'&&e.offsetWidth>0&&e.offsetHeight<60);
  if(!el)return{found:false};
  el.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true}));
  return{found:true,tag:el.tagName,cls:(el.className||'').toString().slice(0,80),href:el.href||null};
});
console.log('click:',JSON.stringify(res));
await new Promise(r=>setTimeout(r,12000));
console.log('url:',page.url(),'hash:',await page.evaluate(()=>location.hash));
const txt=await page.evaluate(()=>(document.body.innerText||'').replace(/\s+/g,' ').slice(0,3000));
console.log('TEXT:',txt);
await page.screenshot({path:'/tmp/itogi-section.png',fullPage:false});
await browser.close();
