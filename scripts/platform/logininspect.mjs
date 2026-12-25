import puppeteer from 'puppeteer';
import fs from 'fs';
const BASE='https://study-mirea389.cloudbpm.ru';
const browser=await puppeteer.launch({headless:true,args:['--no-sandbox','--disable-blink-features=AutomationControlled','--window-size=1400,900'],defaultViewport:{width:1400,height:900}});
const page=await browser.newPage(); page.setDefaultTimeout(120000);
await page.goto(BASE+'/Nui/ViewModule.aspx',{waitUntil:'domcontentloaded'});
await new Promise(r=>setTimeout(r,8000));
const info=await page.evaluate(()=>{
  const inputs=Array.from(document.querySelectorAll('input')).map(e=>({type:e.type,name:e.name,id:e.id,ph:e.placeholder,cls:(e.className||'').slice(0,50)}));
  const btns=Array.from(document.querySelectorAll('button,[role=button],input[type=submit],a')).filter(e=>e.offsetWidth>0).map(e=>e.tagName+'.'+(e.className||'').toString().slice(0,40)+'::'+(e.innerText||e.value||'').slice(0,40));
  return {inputs,btns:btns.slice(0,15)};
});
console.log(JSON.stringify(info,null,1));
await page.screenshot({path:'/tmp/loginpage.png'});
await browser.close();
