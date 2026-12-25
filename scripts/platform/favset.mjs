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
// write favorite profile incl 5da6d7aa
const res=await page.evaluate(()=>new Promise(res=>{
  try{
    BPMSoft.saveUserProfile('Dashboards_DashboardsModule_',{
      activeTabName:'5da6d7aa-9f4e-47e8-9797-4fd493a4a5e2',
      tabs:[
        {id:'5da6d7aa-9f4e-47e8-9797-4fd493a4a5e2',isFavorite:true,sortPosition:-1,isHidden:false,isBaseDashboard:false,isArchive:false},
        {id:'f0723bc9-799c-486f-8724-5057d08a5d57',isFavorite:true,sortPosition:-1,isHidden:false,isBaseDashboard:false,isArchive:false}
      ],
      profileCultureId:'1a778e3f-0a8e-e111-84a3-00155d054c03'
    },false,()=>res('saved'));
    setTimeout(()=>res('timeout'),8000);
  }catch(e){res('err:'+e.message);}
}));
console.log('save:',res);
await new Promise(r=>setTimeout(r,2000));
// reload page and check tabs
await page.reload({waitUntil:'domcontentloaded'});
await page.waitForFunction(()=>document.body.innerText.includes('ProfIT'),{timeout:120000});
await new Promise(r=>setTimeout(r,12000));
const tabs=await page.evaluate(()=>{
  const c=document.querySelector('.ts-tabpanel-items');
  const seen=new Map();
  const collect=()=>{document.querySelectorAll('li.ts-box-sizing').forEach(e=>{const t=(e.innerText||'').trim();if(t)seen.set(t,true);});};
  collect();
  return new Promise(done=>{
    let i=0;
    const step=()=>{if(c)c.scrollLeft=c.scrollWidth;collect();if(++i<12)setTimeout(step,350);else done([...seen.keys()]);};
    step();
  });
});
console.log('tabs:',JSON.stringify(tabs));
await browser.close();
