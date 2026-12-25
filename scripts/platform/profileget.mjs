import puppeteer from 'puppeteer';
import fs from 'fs';
const state=JSON.parse(fs.readFileSync('/tmp/bpmsoft-supervisor.state.json','utf8'));
const BASE='https://study-mirea389.cloudbpm.ru';
const browser=await puppeteer.launch({headless:true,args:['--no-sandbox','--disable-blink-features=AutomationControlled','--window-size=1600,1000'],defaultViewport:{width:1600,height:1000}});
const page=await browser.newPage(); page.setDefaultTimeout(120000);
await page.setCookie(...state.cookies);
await page.goto(BASE+'/Nui/ViewModule.aspx',{waitUntil:'domcontentloaded'});
await page.evaluate((e)=>{for(const {name,value} of e)localStorage.setItem(name,value)},state.origins[0].localStorage);
await page.reload({waitUntil:'domcontentloaded'});
await page.waitForFunction(()=>document.body.innerText.length>200,{timeout:120000});
await new Promise(r=>setTimeout(r,5000));
const prof=await page.evaluate(async()=>{
  const keys=['ChuPromoCohortStat7386c037SectionGridSettingsGridDataView','ChuPromoCohortStat7386c037SectionGridDataViewFilters','ChuPromoCohortStat7386c037SectionActiveViewSettingsProfile','Dashboards_DashboardsModule'];
  const out={};
  for(const k of keys){
    out[k]=await new Promise(res=>{
      try{BPMSoft.require(['profile!'+k],p=>res(p),null);}catch(e){res('ERR '+e.message);}
      setTimeout(()=>res('TIMEOUT'),8000);
    });
  }
  return out;
});
console.log(JSON.stringify(prof,null,1).slice(0,8000));
await browser.close();
