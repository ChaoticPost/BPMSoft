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
await page.evaluate(()=>{location.hash='#SectionModuleV2/LeadSectionV2'});
await new Promise(r=>setTimeout(r,15000));
const info=await page.evaluate(()=>{
  const t=document.body.innerText;
  const cand=[];
  document.querySelectorAll('*').forEach(e=>{
    if(e.offsetWidth&&e.children.length<5){
      const x=(e.innerText||'').trim();
      if(/Список|Канбан|Аналитик|Итоги|Представлен/.test(x)&&x.length<50)cand.push(e.tagName+'.'+(e.className||'').toString().slice(0,45)+'::'+x.slice(0,50));
    }
  });
  return {hash:location.hash,cand:[...new Set(cand)].slice(0,30)};
});
console.log(JSON.stringify(info,null,1));
await browser.close();
