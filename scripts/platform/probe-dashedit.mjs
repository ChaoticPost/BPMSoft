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
await new Promise(r=>setTimeout(r,8000));
// dump all clickable elements in dashboard area
const info = await page.evaluate(()=>{
  const out=[];
  for(const e of document.querySelectorAll('a,button,[class*=btn],[class*=button],[class*=edit],[class*=menu],[role=button],span[t],i')){
    const t=(e.innerText||e.title||e.getAttribute('data-item-marker')||'').trim();
    const cls=(e.className||'').toString();
    if(e.offsetWidth>0 && /измен|редакт|edit|настро|manage|dash|widget|⋮|\.\.\./i.test(t+' '+cls+' '+(e.getAttribute('data-item-marker')||''))){
      out.push({tag:e.tagName,text:t.slice(0,60),cls:cls.slice(0,90),marker:e.getAttribute('data-item-marker')||'',id:e.id});
    }
    if(out.length>60)break;
  }
  // also dump elements with title attrs in widget headers
  const wh=[...document.querySelectorAll('[class*=widget-header],[class*=module-container] *')].filter(e=>e.offsetWidth>0&&(e.title||e.getAttribute('data-item-marker'))).map(e=>({tag:e.tagName,title:e.title,marker:e.getAttribute('data-item-marker'),cls:(e.className||'').toString().slice(0,70)})).slice(0,30);
  return {clickables:out, widgetHints:wh};
});
console.log(JSON.stringify(info,null,1));
await page.screenshot({path:'/tmp/bpmsoft-dashmod-editprobe.png'});
await browser.close();
