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
const info=await page.evaluate(()=>{
  const out={tabs:[],views:[],buttons:[],details:[]};
  document.querySelectorAll('[role=tab],.ts-tab,[class*=tab],.t-tabs').forEach(e=>{
    if(e.offsetWidth>0&&(e.innerText||'').trim())out.tabs.push(e.tagName+'.'+(e.className||'').toString().slice(0,40)+'::'+(e.innerText||'').trim().slice(0,60));
  });
  // view switcher candidates
  document.querySelectorAll('[class*=view],[class*=View],[class*=mode],[class*=Mode]').forEach(e=>{
    if(e.offsetWidth>0&&(e.innerText||'').trim()&&e.children.length<5)out.views.push(e.tagName+'.'+(e.className||'').toString().slice(0,50)+'::'+(e.innerText||'').trim().slice(0,60));
  });
  // section action buttons
  document.querySelectorAll('.section-wrap button,.section-wrap [class*=btn],.section-wrap [data-item-marker]').forEach(e=>{
    if(e.offsetWidth>0){const t=((e.innerText||'').trim()+'|'+(e.getAttribute('data-item-marker')||'')).slice(0,70);if(t.replace(/[|\s]/g,''))out.buttons.push(t);}
  });
  return out;
});
console.log(JSON.stringify(info,null,1));
await page.screenshot({path:'/tmp/sectviews.png'});
await browser.close();
