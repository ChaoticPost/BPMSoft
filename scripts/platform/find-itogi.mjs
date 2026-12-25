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
await new Promise(r=>setTimeout(r,6000));
const res=await page.evaluate(()=>{
  const els=Array.from(document.querySelectorAll('li,a,div,span')).filter(e=>(e.innerText||'').trim()==='Итоги'&&e.offsetWidth>0);
  return els.map(e=>{
    // find ancestor workplace group
    let anc=e,wp='';
    for(let i=0;i<8&&anc;i++){anc=anc.parentElement;const t=(anc&&anc.innerText||'').slice(0,200);if(/Продажи|OCC|ProfIT/.test(t)&&t.length<300){wp=t.replace(/\s+/g,' ').slice(0,120);break;}}
    return {tag:e.tagName,cls:(e.className||'').toString().slice(0,60),wp};
  });
});
console.log(JSON.stringify(res,null,1));
await browser.close();
