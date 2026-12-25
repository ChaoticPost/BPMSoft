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
const res=await page.evaluate(()=>new Promise(res=>{
  const out={};
  try{
    out.hasSave=typeof BPMSoft!=='undefined'&&typeof BPMSoft.saveUserProfile;
    out.hasRequire=typeof require!=='undefined'||typeof requirejs!=='undefined';
    const req=window.require||window.requirejs;
    if(req&&BPMSoft){
      // try loading the profile key variants
      const keys=['profile!Dashboards_DashboardsModule_','profile!Dashboards_DashboardsModule','profile!DashboardId'];
      let pending=keys.length;
      keys.forEach(k=>{
        try{
          req([k],p=>{out[k]=p; if(--pending===0)res(out);},()=>{out[k]='ERR'; if(--pending===0)res(out);});
        }catch(e){out[k]='EXC:'+e.message; if(--pending===0)res(out);}
      });
      setTimeout(()=>res(out),8000);
    } else res(out);
  }catch(e){out.err=e.message;res(out);}
}));
console.log(JSON.stringify(res,null,1));
await browser.close();
