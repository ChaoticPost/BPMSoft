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
// dump EVERYTHING clickable in center panel excluding tab LIs and widget full-screen btns
const info=await page.evaluate(()=>{
  const cp=document.querySelector('.center-panel-content')||document.querySelector('.center-panel')||document.body;
  const out=[];
  cp.querySelectorAll('*').forEach(e=>{
    if(!e.offsetWidth||!e.offsetHeight)return;
    const r=e.getBoundingClientRect();
    if(r.top>400)return; // only top area of content
    const cs=getComputedStyle(e);
    const clickable=cs.cursor==='pointer'||e.tagName==='BUTTON'||e.getAttribute('role')==='button'||e.className.toString().includes('btn')||e.className.toString().includes('icon');
    if(clickable){
      const t=((e.innerText||'').trim().slice(0,50)+'|'+(e.getAttribute('data-item-marker')||'')+'|'+(e.getAttribute('aria-label')||'')+'|'+(e.getAttribute('title')||'')+'|'+(e.className||'').toString().slice(0,60)).slice(0,160);
      out.push(e.tagName+'@'+Math.round(r.top)+','+Math.round(r.left)+' :: '+t);
    }
  });
  return [...new Set(out)].slice(0,80);
});
console.log(info.join('\n'));
await browser.close();
