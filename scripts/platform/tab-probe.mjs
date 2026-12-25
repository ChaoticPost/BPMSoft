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
const dump = await page.evaluate(() => {
  const res={tabs:[],labels:[],inputs:[]};
  // tabs: elements whose text is exactly a tab name
  document.querySelectorAll('*').forEach(e=>{
    const t=(e.innerText||'').trim();
    if(['Визы','Содержание теста','Лента','Файлы и примечания'].includes(t) && e.offsetWidth>0 && e.children.length<=3){
      res.tabs.push({tag:e.tagName,cls:(e.className||'').toString().slice(0,80),text:t,parent:(e.parentElement?(e.parentElement.className||'').toString().slice(0,60):'')});
    }
  });
  // labeled editors: find elements with class containing 'label' or caption
  document.querySelectorAll('[class*=t-label],[class*=label-wrap],[class*=editor-label],[class*=control-label]').forEach(e=>{
    const t=(e.innerText||'').trim();
    if(t&&t.length<50&&e.offsetWidth>0) res.labels.push({cls:(e.className||'').toString().slice(0,60),text:t.slice(0,40)});
  });
  // inputs with placeholder/name
  document.querySelectorAll('input,textarea').forEach(e=>{
    if(e.offsetWidth>0) res.inputs.push({type:e.type,name:e.name,ph:e.placeholder,dis:e.disabled,ro:e.readOnly,val:(e.value||'').slice(0,40)});
  });
  return res;
});
console.log(JSON.stringify(dump,null,1).slice(0,6000));
await browser.close();
