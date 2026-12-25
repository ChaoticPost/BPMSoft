import puppeteer from 'puppeteer';
import fs from 'fs';
const state=JSON.parse(fs.readFileSync('/tmp/bpmsoft-supervisor.state.json','utf8'));
const BASE='https://study-mirea389.cloudbpm.ru';
const browser=await puppeteer.launch({headless:true,args:['--no-sandbox','--disable-blink-features=AutomationControlled'],defaultViewport:{width:1200,height:900}});
const page=await browser.newPage(); page.setDefaultTimeout(120000);
const urls=[];
page.on('response',r=>{const u=r.url();if(/\.js(\?|$)/i.test(u))urls.push(u);});
await page.setCookie(...state.cookies);
await page.goto(BASE+'/Nui/ViewModule.aspx',{waitUntil:'domcontentloaded'});
await page.evaluate((e)=>{for(const {name,value} of e)localStorage.setItem(name,value)},state.origins[0].localStorage);
await page.reload({waitUntil:'domcontentloaded'});
await page.waitForFunction(()=>document.body.innerText.length>200,{timeout:120000});
await new Promise(r=>setTimeout(r,5000));
await page.evaluate(()=>{location.hash='#SectionModuleV2/ChuPromoCohortStat7386c037Section'});
await new Promise(r=>setTimeout(r,20000));
// inspect loader state
const info=await page.evaluate(()=>{
  const out={hasRequire:typeof require, reqUrl:null, paths:null};
  try{ if(window.require&&require.toUrl) out.reqUrl=require.toUrl('SectionModuleV2'); }catch(e){out.err=String(e);}
  try{ out.amdConfigKeys=Object.keys(window.BPMSoft&&BPMSoft.configuration?BPMSoft.configuration:{}).slice(0,30);}catch(e){}
  try{ out.structHas=Object.keys(window.BPMSoft.configuration.Structures||{}).filter(k=>/Section|Dashboard/i.test(k)).slice(0,60);}catch(e){}
  return out;
});
console.log(JSON.stringify(info,null,1).slice(0,3000));
console.log('JS URLS sample:');
urls.slice(-60).forEach(u=>console.log(' ',u.slice(0,160)));
fs.writeFileSync('/tmp/netjs_urls.json',JSON.stringify(urls,null,1));
await browser.close();
