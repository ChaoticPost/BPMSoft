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
await page.evaluate(()=>{location.hash='#DashboardsModule'});
await page.waitForFunction(()=>document.body.innerText.includes('ProfIT.'),{timeout:120000});
await new Promise(r=>setTimeout(r,10000));
// dump the top area: section header + all icon buttons with titles/tooltips
const info=await page.evaluate(()=>{
  const out={header:[],icons:[]};
  // header area - find elements near top of center panel
  document.querySelectorAll('.center-panel [class*=header], .center-panel [class*=caption], .center-panel [class*=title]').forEach(e=>{
    if(e.offsetWidth>0&&(e.innerText||'').trim())out.header.push(e.tagName+'.'+(e.className||'').toString().slice(0,50)+'::'+(e.innerText||'').trim().slice(0,60));
  });
  // all elements with title/tooltip/aria-label or icon classes
  document.querySelectorAll('[title],[data-qtip],[aria-label],[class*=icon],[class*=filter],[class*=Filter],[class*=search],[class*=Search]').forEach(e=>{
    if(e.offsetWidth>0){
      const t=[e.getAttribute('title'),e.getAttribute('data-qtip'),e.getAttribute('aria-label'),(e.innerText||'').trim()].filter(Boolean).join('|').slice(0,100);
      if(t)out.icons.push(e.tagName+'.'+(e.className||'').toString().slice(0,60)+'::'+t);
    }
  });
  return {header:[...new Set(out.header)].slice(0,30),icons:[...new Set(out.icons)].slice(0,60)};
});
console.log(JSON.stringify(info,null,1));
await page.screenshot({path:'/tmp/dashhdr.png'});
await browser.close();
