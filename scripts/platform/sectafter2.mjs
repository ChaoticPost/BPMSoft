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
await new Promise(r=>setTimeout(r,18000));
const info=await page.evaluate(()=>{
  const t=document.body.innerText;
  const hits={hasItogi:t.includes('Итоги'),hasAnalitika:/Аналитик/i.test(t),hasR3:t.includes('R-3'),hasDashboard:!!document.querySelector('[class*=dashboard],[id*=dashboard]')};
  // elements containing Итоги/Аналитика that are clickable
  const cand=[];
  document.querySelectorAll('*').forEach(e=>{
    if(e.offsetWidth&&e.children.length<4){
      const x=(e.innerText||'').trim();
      if(/^(Итоги|Аналитика|Дашборд)/.test(x)&&x.length<40)cand.push(e.tagName+'.'+(e.className||'').toString().slice(0,50)+'::'+x);
    }
  });
  hits.cand=[...new Set(cand)].slice(0,20);
  // view switcher: look for elements with multiple short text options
  const vs=[];
  document.querySelectorAll('[class*=view],[class*=switch],[class*=mode]').forEach(e=>{
    if(e.offsetWidth&&(e.innerText||'').trim()&&(e.innerText||'').length<100)vs.push(e.tagName+'.'+(e.className||'').toString().slice(0,50)+'::'+(e.innerText||'').trim().slice(0,80));
  });
  hits.views=[...new Set(vs)].slice(0,20);
  return hits;
});
console.log(JSON.stringify(info,null,1));
await page.screenshot({path:'/tmp/sectafter2.png'});
await browser.close();
