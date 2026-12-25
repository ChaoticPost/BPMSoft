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
await page.evaluate(()=>{location.hash='#DashboardsModule'});
await page.waitForFunction(()=>document.body.innerText.includes('ProfIT.'),{timeout:120000});
await new Promise(r=>setTimeout(r,8000));
const info=await page.evaluate(()=>{
  // find scrollable ancestors of tab strip
  const tabs=document.querySelectorAll('[tabid]');
  const first=tabs[0];
  let p=first,chain=[];
  for(let i=0;i<8&&p;i++){chain.push({tag:p.tagName,cls:(p.className||'').toString().slice(0,60),sw:p.scrollWidth,cw:p.clientWidth,sh:p.scrollHeight,ch:p.clientHeight});p=p.parentElement;}
  // all elements with overflow scroll near tabs
  const scrollers=Array.from(document.querySelectorAll('*')).filter(e=>e.scrollWidth>e.clientWidth+10&&e.clientWidth>100).map(e=>({cls:(e.className||'').toString().slice(0,60),sw:e.scrollWidth,cw:e.clientWidth}));
  return {chain,scrollers:scrollers.slice(0,10),tabCount:tabs.length};
});
console.log(JSON.stringify(info,null,1));
await browser.close();
