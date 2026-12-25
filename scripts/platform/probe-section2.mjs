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
await page.evaluate(()=>{location.hash='#SectionModuleV2/ChuPromoCohortStat7386c037Section'});
await new Promise(r=>setTimeout(r,12000));
// dump ALL elements with any text in the work area (right of nav)
const info=await page.evaluate(()=>{
  const main=document.querySelector('.ts-main-content, [class*=work-area], [class*=section-module], body');
  const els=Array.from(document.querySelectorAll('*')).filter(e=>e.offsetWidth>0&&e.offsetHeight>0&&(e.innerText||'').trim().length<60&&(e.children.length===0||e.tagName.match(/BUTTON|A|LI|SPAN|DIV/)));
  const seen=new Set(); const out=[];
  for(const e of els){
    const t=(e.innerText||'').trim();
    if(!t||seen.has(t))continue; seen.add(t);
    const cls=(e.className||'').toString();
    if(/btn|button|action|menu|tab|dash|chart|icon|tool/i.test(cls)||/Добавить|Действия|Фильтр|Сортир|анализ|отчет|дашборд/i.test(t))
      out.push({tag:e.tagName,cls:cls.slice(0,60),txt:t.slice(0,60)});
  }
  return out.slice(0,80);
});
console.log(JSON.stringify(info,null,1));
await browser.close();
