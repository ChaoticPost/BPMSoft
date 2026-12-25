// Fetch AMD module source via the app's own loader in a live session.
import puppeteer from 'puppeteer';
import fs from 'fs';
const [, , stateFile, ...mods] = process.argv;
const BASE='https://study-mirea389.cloudbpm.ru';
const state=JSON.parse(fs.readFileSync(stateFile,'utf8'));
const browser=await puppeteer.launch({headless:true,args:['--no-sandbox','--disable-blink-features=AutomationControlled'],defaultViewport:{width:1200,height:900}});
const page=await browser.newPage(); page.setDefaultTimeout(120000);
await page.setCookie(...state.cookies);
await page.goto(BASE+'/Nui/ViewModule.aspx',{waitUntil:'domcontentloaded'});
await page.evaluate((e)=>{for(const {name,value} of e)localStorage.setItem(name,value)},state.origins[0].localStorage);
await page.reload({waitUntil:'domcontentloaded'});
await page.waitForFunction(()=>document.body.innerText.length>200,{timeout:120000});
await new Promise(r=>setTimeout(r,5000));
for(const m of mods){
  const src=await page.evaluate(async(mod)=>{
    return await new Promise(res=>{
      try{
        // Ext.Loader / requirejs: fetch module via require.toUrl then XHR text
        const url=(window.require&&require.toUrl)?require.toUrl(mod)+'.js':null;
        if(!url){res('NO_URL');return;}
        fetch(url,{credentials:'include'}).then(r=>r.text()).then(t=>res(t)).catch(e=>res('ERR '+e.message));
      }catch(e){res('EXC '+e.message);}
    });
  },m);
  const fn='/tmp/mod_'+m.replace(/[^\w]/g,'_')+'.js';
  fs.writeFileSync(fn,src||'');
  console.log(m,'->',fn,(src||'').length,'bytes');
}
await browser.close();
