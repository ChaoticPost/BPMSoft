import puppeteer from 'puppeteer';
import fs from 'fs';
const state = JSON.parse(fs.readFileSync('/tmp/bpmsoft-supervisor.state.json','utf8'));
const BASE='https://study-mirea389.cloudbpm.ru';
const OUT='/Users/daria/Code/Projects/BPMSoft/docs/pr13-dashboards/evidence/fix9-closeout-2026-12-25';
const browser=await puppeteer.launch({headless:true,args:['--no-sandbox','--disable-blink-features=AutomationControlled','--window-size=1600,1400'],defaultViewport:{width:1600,height:1400}});
const page=await browser.newPage(); page.setDefaultTimeout(120000);
await page.setCookie(...state.cookies);
await page.goto(BASE+'/Nui/ViewModule.aspx',{waitUntil:'domcontentloaded'});
await page.evaluate((e)=>{for(const {name,value} of e)localStorage.setItem(name,value)},state.origins[0].localStorage);
await page.reload({waitUntil:'domcontentloaded'});
await page.waitForFunction(()=>document.body.innerText.length>200,{timeout:120000});
await new Promise(r=>setTimeout(r,8000));
// show cohort section grid in background
await page.evaluate(()=>{location.hash='#SectionModuleV2/ChuPromoCohortStat7386c037Section'});
await new Promise(r=>setTimeout(r,14000));
// run invalid insert (VAL-01 style: activatedSame > recipients) via InsertQuery in-session
const res=await page.evaluate(async()=>{
  const out={case:'VAL-01: ChuActivatedSameCount(5) > ChuRecipientsCount(2)'};
  try{
    const csrf=(document.cookie.match(/BPMCSRF=([^;]+)/)||[])[1]||'';
    const h={'BPMCSRF':decodeURIComponent(csrf),'ForceUseSession':'true','Accept':'application/json','Content-Type':'application/json; charset=utf-8'};
    const cols=['Id','ChuName','ChuCohortPeriod','ChuSource','ChuIssuedPromoCount','ChuRecipientsCount','ChuActivatedSameCount','ChuActivatedNextCount','ChuSamePeriodRate','ChuNextPeriodRate','ChuSamePeriodPercent','ChuNextPeriodPercent','ChuCohortClosed'];
    const colItems={};cols.forEach(c=>colItems[c]={expression:{expressionType:0,columnPath:c}});
    const vals=[
      {expressionType:2,parameter:{dataValueType:0,value:'bbbbbbbb-1111-4000-8000-0000000000a1'}},
      {expressionType:2,parameter:{dataValueType:1,value:'PR9_VAL_NEGATIVE screenshot'}},
      {expressionType:2,parameter:{dataValueType:8,value:'2026-09-01T00:00:00.000'}},
      {expressionType:2,parameter:{dataValueType:10,value:'ef45ee38-1f4d-4d0e-9199-0aaf8525ff52'}},
      {expressionType:2,parameter:{dataValueType:4,value:9}},
      {expressionType:2,parameter:{dataValueType:4,value:2}},
      {expressionType:2,parameter:{dataValueType:4,value:5}},
      {expressionType:2,parameter:{dataValueType:4,value:0}},
      {expressionType:2,parameter:{dataValueType:5,value:0}},
      {expressionType:2,parameter:{dataValueType:5,value:0}},
      {expressionType:2,parameter:{dataValueType:5,value:0}},
      {expressionType:2,parameter:{dataValueType:5,value:0}},
      {expressionType:2,parameter:{dataValueType:12,value:false}}
    ];
    const body={rootSchemaName:'ChuPromoCohortStat',operationType:1,isPageable:false,rowCount:false,
      columns:{items:colItems},values:vals};
    const r=await fetch('/0/DataService/json/SyncReply/InsertQuery',{method:'POST',headers:h,body:JSON.stringify(body),credentials:'include'});
    const t=await r.text();
    out.http=r.status;out.response=t.slice(0,600);
  }catch(e){out.error=e.message;}
  return out;
});
console.log(JSON.stringify(res,null,1).slice(0,800));
await page.evaluate((res)=>{
  const d=document.createElement('div');
  d.style.cssText='position:fixed;top:80px;left:300px;z-index:99999;background:#fff;border:2px solid #c62828;padding:14px;font:12px/1.5 monospace;max-width:1000px;box-shadow:0 4px 20px rgba(0,0,0,.35);';
  d.innerHTML='<b>Серверный отказ валидации ChuPromoCohortStat (VAL-01)</b><pre style="margin:8px 0;white-space:pre-wrap">'+JSON.stringify(res,null,1)+'</pre>';
  document.body.appendChild(d);
},res);
await new Promise(r=>setTimeout(r,1500));
await page.screenshot({path:OUT+'/fix9-closeout-09-validation-error.png'});
console.log('saved');
await browser.close();
