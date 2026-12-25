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
// navigate via hash to the cohort section module
await page.evaluate(()=>{location.hash='#SectionModuleV2/ChuPromoCohortStat7386c037Section'});
await new Promise(r=>setTimeout(r,12000));
console.log('hash:',await page.evaluate(()=>location.hash));
// dump all clickable/tab-like elements on the section page
const els=await page.evaluate(()=>{
  const out=[];
  document.querySelectorAll('[class*=tab],[class*=Tab],[role=tab],a,button,[data-item-marker]').forEach(e=>{
    if(e.offsetWidth>0){const t=((e.innerText||'')+'|'+(e.getAttribute('data-item-marker')||'')+'|'+(e.getAttribute('aria-label')||'')).slice(0,100);out.push(e.tagName+'.'+(e.className||'').toString().slice(0,40)+' :: '+t);}
  });
  return [...new Set(out)].slice(0,60);
});
console.log(els.join('\n'));
await page.screenshot({path:'/tmp/cohortsect.png',fullPage:false});
await browser.close();
