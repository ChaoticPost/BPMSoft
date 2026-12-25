import puppeteer from 'puppeteer';
import fs from 'fs';
const state = JSON.parse(fs.readFileSync('/tmp/bpmsoft-supervisor.state.json','utf8'));
const BASE='https://study-mirea389.cloudbpm.ru';
const browser=await puppeteer.launch({headless:true,args:['--no-sandbox','--disable-blink-features=AutomationControlled']});
const page=await browser.newPage();
await page.setCookie(...state.cookies);
await page.goto(BASE+'/Nui/ViewModule.aspx',{waitUntil:'domcontentloaded'});
await page.evaluate((e)=>{for(const {name,value} of e)localStorage.setItem(name,value)},state.origins[0].localStorage);
await page.reload({waitUntil:'domcontentloaded'});
await page.waitForFunction(()=>document.body.innerText.length>200,{timeout:120000});
await new Promise(r=>setTimeout(r,5000));
await page.evaluate(()=>{location.hash='#DashboardsModule'});
await page.waitForFunction(()=>document.body.innerText.includes('ProfIT.'),{timeout:120000});
await new Promise(r=>setTimeout(r,8000));
// get AMD module source for DashboardModule
const src=await page.evaluate(async()=>{
  return await new Promise(res=>{
    try{
      requirejs(['DashboardModule'],m=>{
        // module loaded; can't easily get source. Try the defined path
        res('loaded:'+Object.keys(m||{}).slice(0,20).join(','));
      },e=>res('err:'+e));
    }catch(e){res('exc:'+e.message);}
  });
});
console.log(src);
// fetch the module file directly
const files=await page.evaluate(async()=>{
  const urls=[];
  document.querySelectorAll('script[src]').forEach(s=>urls.push(s.src));
  return urls.filter(u=>/dashboard|Dashboard/i.test(u));
});
console.log('dash scripts:',files);
await browser.close();
