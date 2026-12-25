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
await page.evaluate(()=>{location.hash='#SectionModuleV2/ChuPromoCohortStat7386c037Section'});
await new Promise(r=>setTimeout(r,15000));
await page.evaluate(()=>{const b=document.getElementById('view-button-GridDataView-wrapperEl');b&&b.dispatchEvent(new MouseEvent('click',{bubbles:true}));});
await new Promise(r=>setTimeout(r,10000));
const info=await page.evaluate(()=>{
  const out={hasExt:typeof Ext!=='undefined',cm:null,vms:[]};
  try{
    // find components whose id contains Section or Grid
    const all=Ext.ComponentManager.all?Ext.ComponentManager.all.items:null;
    out.allCount=all?all.length:-1;
    const hits=[];
    if(all)all.each(c=>{
      const id=c.id||'';
      if(/Section|Grid|Filter/i.test(id)&&hits.length<60)hits.push(id);
    });
    out.hits=hits;
  }catch(e){out.err=String(e);}
  return out;
});
console.log(JSON.stringify(info,null,1).slice(0,4000));
await browser.close();
