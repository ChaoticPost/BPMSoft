import puppeteer from 'puppeteer';
import fs from 'fs';
const state = JSON.parse(fs.readFileSync('/tmp/bpmsoft-supervisor.state.json','utf8'));
const browser = await puppeteer.launch({headless:true,args:['--no-sandbox','--disable-blink-features=AutomationControlled'],defaultViewport:{width:1600,height:1000}});
const page = await browser.newPage();
page.setDefaultTimeout(120000);
await page.setCookie(...state.cookies);
await page.goto('https://study-mirea389.cloudbpm.ru/Nui/ViewModule.aspx',{waitUntil:'domcontentloaded'});
await page.evaluate((e)=>{for(const {name,value} of e) localStorage.setItem(name,value)},state.origins[0].localStorage);
await page.reload({waitUntil:'domcontentloaded'});
await page.waitForFunction(()=>document.body.innerText.includes('Промокоды'),{timeout:120000});
await new Promise(r=>setTimeout(r,3000));
const html = await page.evaluate(()=>{
  const items=[...document.querySelectorAll('.p-panelmenu-item')];
  const it=items.find(e=>(e.innerText||'').trim()==='Итоги');
  return it? it.outerHTML.slice(0,3000):'NOT FOUND';
});
console.log(html);
await browser.close();
