import puppeteer from 'puppeteer';
import fs from 'fs';
const state = JSON.parse(fs.readFileSync('/tmp/bpmsoft-supervisor.state.json','utf8'));
const browser = await puppeteer.launch({headless:true,args:['--no-sandbox','--disable-blink-features=AutomationControlled'],defaultViewport:{width:1600,height:1000}});
const page = await browser.newPage();
page.setDefaultTimeout(150000);
await page.setCookie(...state.cookies);
await page.goto('https://study-mirea389.cloudbpm.ru/Nui/ViewModule.aspx',{waitUntil:'domcontentloaded'});
await page.evaluate((e)=>{for(const {name,value} of e) localStorage.setItem(name,value)},state.origins[0].localStorage);
await page.reload({waitUntil:'domcontentloaded'});
await page.waitForFunction(()=>document.body.innerText.length>200,{timeout:150000});
await new Promise(r=>setTimeout(r,4000));
await page.evaluate(()=>{location.hash='#DashboardsModule'});
await page.waitForFunction(()=>document.body.innerText.includes('ProfIT.'),{timeout:120000});
await new Promise(r=>setTimeout(r,10000));
// find the ProfIT dashboard tab LI and dump its outerHTML + siblings' buttons
const html = await page.evaluate(()=>{
  const tabs=[...document.querySelectorAll('li.ts-box-sizing')];
  const t=tabs.find(e=>(e.innerText||'').trim()==='ProfIT. Контроль данных');
  if(!t) return 'notfound';
  return {self:t.outerHTML.slice(0,3000), parent:t.parentElement.outerHTML.slice(0,3000)};
});
console.log(JSON.stringify(html,null,1));
// look for edit/pencil icons anywhere with dashboard context
const icons = await page.evaluate(()=>{
  const out=[];
  for(const e of document.querySelectorAll('[class*=edit],[class*=pencil],[class*=setting],[class*=gear],[class*=manage],i,span[style*=background-image]')){
    const r=e.getBoundingClientRect();
    if(e.offsetWidth>0 && r.top<400){
      out.push({tag:e.tagName,cls:(e.className||'').toString().slice(0,80),style:(e.getAttribute('style')||'').slice(0,120),text:(e.innerText||'').trim().slice(0,30),marker:e.getAttribute('data-item-marker')||''});
    }
    if(out.length>40)break;
  }
  return out;
});
console.log('ICONS:',JSON.stringify(icons,null,1));
await browser.close();
