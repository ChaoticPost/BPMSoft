import puppeteer from 'puppeteer';
import fs from 'fs';
const BASE='https://study-mirea389.cloudbpm.ru';
const browser=await puppeteer.launch({headless:true,args:['--no-sandbox','--disable-blink-features=AutomationControlled','--window-size=1400,900'],defaultViewport:{width:1400,height:900}});
const page=await browser.newPage(); page.setDefaultTimeout(120000);
await page.goto(BASE+'/Nui/ViewModule.aspx',{waitUntil:'domcontentloaded'});
await new Promise(r=>setTimeout(r,8000));
const info=await page.evaluate(()=>{
  const inputs=Array.from(document.querySelectorAll('input')).map(e=>e.id||e.type);
  // all clickable text elements
  const clicks=Array.from(document.querySelectorAll('*')).filter(e=>e.offsetWidth>0&&e.children.length<3&&/Войти|Вход|Забыли|password|login/i.test((e.innerText||'')+' '+(e.id||'')+' '+(e.className||''))).map(e=>e.tagName+'#'+e.id+'.'+(e.className||'').toString().slice(0,40)+'::'+(e.innerText||'').trim().slice(0,40));
  return {inputs,clicks:[...new Set(clicks)].slice(0,20)};
});
console.log(JSON.stringify(info,null,1));
await browser.close();
