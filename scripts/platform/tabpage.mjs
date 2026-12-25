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
await new Promise(r=>setTimeout(r,10000));
// inspect the tab strip container: find parent of the tabs and look for pager
const info=await page.evaluate(()=>{
  const tabs=Array.from(document.querySelectorAll('li.ts-box-sizing'));
  const t0=tabs.find(t=>(t.innerText||'').trim().length>0);
  let cont=t0, chain=[];
  for(let i=0;i<6&&cont;i++){chain.push({cls:(cont.className||'').toString().slice(0,90),sh:cont.scrollHeight,sw:cont.scrollWidth,ch:cont.clientHeight,cw:cont.clientWidth});cont=cont.parentElement;}
  // look for pager elements near tabs
  const pagers=Array.from(document.querySelectorAll('[class*=paginator],[class*=pager],[class*=pagination],[class*=page-]')).filter(e=>e.offsetWidth>0).map(e=>({cls:(e.className||'').toString().slice(0,80),txt:(e.innerText||'').trim().slice(0,60)}));
  return {chain,pagers:pagers.slice(0,10)};
});
console.log(JSON.stringify(info,null,1));
await browser.close();
