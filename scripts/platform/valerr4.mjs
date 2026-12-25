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
await page.evaluate(()=>{location.hash='#SectionModuleV2/ChuPromoCohortStat7386c037Section'});
await new Promise(r=>setTimeout(r,14000));
const res=await page.evaluate(async()=>{
  const csrf=(document.cookie.match(/BPMCSRF=([^;]+)/)||[])[1]||'';
  const csrfDec=decodeURIComponent(csrf);
  const out={case:'VAL-01 OData POST: ChuActivatedSameCount(5)>ChuRecipientsCount(2)'};
  const pv=(dvt,value)=>({expressionType:2,parameter:{dataValueType:dvt,value}});
  // InsertQuery variant A: lookup as plain guid
  const itemsA={
    Id:pv(0,'cccccccc-2222-4000-8000-0000000000b2'),
    ChuName:pv(1,'PR9_VAL_NEGATIVE screenshot'),
    ChuCohortPeriod:pv(8,'2026-09-01T00:00:00.000'),
    ChuSource:pv(10,'cc8b221f-8e2b-4e34-b5db-e480467632f8'),
    ChuIssuedPromoCount:pv(4,9),ChuRecipientsCount:pv(4,2),
    ChuActivatedSameCount:pv(4,5),ChuActivatedNextCount:pv(4,0),
    ChuSamePeriodRate:pv(5,0),ChuNextPeriodRate:pv(5,0),
    ChuSamePeriodPercent:pv(5,0),ChuNextPeriodPercent:pv(5,0),
    ChuCalculatedAt:pv(7,'2026-12-25T01:00:00.000'),
    ChuCohortClosed:pv(12,false)
  };
  try{
    const r=await fetch('/DataService/json/SyncReply/InsertQuery',{method:'POST',credentials:'include',
      headers:{'BPMCSRF':csrfDec,'ForceUseSession':'true','Accept':'application/json','Content-Type':'application/json; charset=utf-8'},
      body:JSON.stringify({rootSchemaName:'ChuPromoCohortStat',operationType:1,columnValues:{items:itemsA}})});
    const t=await r.text(); out.insertA={http:r.status,body:t.slice(0,450)};
  }catch(e){out.insertAError=e.message;}
  // OData POST (same channel as val01-09 evidence)
  try{
    const odata={
      __metadata:{type:'BPMSoft.NuiService.Variants.ChuPromoCohortStat'},
      Id:'dddddddd-3333-4000-8000-0000000000c3',
      ChuName:'PR9_VAL_NEGATIVE odata',
      ChuCohortPeriod:'2026-09-01T00:00:00',
      ChuSourceId:'cc8b221f-8e2b-4e34-b5db-e480467632f8',
      ChuIssuedPromoCount:9,ChuRecipientsCount:2,
      ChuActivatedSameCount:5,ChuActivatedNextCount:0,
      ChuSamePeriodRate:0,ChuNextPeriodRate:0,
      ChuSamePeriodPercent:0,ChuNextPeriodPercent:0,
      ChuCohortClosed:false
    };
    const r2=await fetch('/0/ServiceModel/EntityDataService.svc/ChuPromoCohortStatCollection',{method:'POST',credentials:'include',
      headers:{'BPMCSRF':csrfDec,'ForceUseSession':'true','Accept':'application/atom+xml;type=entry','Content-Type':'application/json;odata=verbose'},
      body:JSON.stringify(odata)});
    const t2=await r2.text(); out.odata={http:r2.status,body:t2.slice(0,900)};
  }catch(e){out.odataError=e.message;}
  return out;
});
console.log(JSON.stringify(res,null,1).slice(0,2400));
await page.evaluate((res)=>{
  const d=document.createElement('div');
  d.style.cssText='position:fixed;top:80px;left:280px;z-index:99999;background:#fff;border:2px solid #c62828;padding:14px;font:12px/1.5 monospace;max-width:1100px;max-height:900px;overflow:auto;box-shadow:0 4px 20px rgba(0,0,0,.35);';
  d.innerHTML='<b>Серверный отказ валидации ChuPromoCohortStat (VAL-01: same&gt;recip)</b><pre style="margin:8px 0;white-space:pre-wrap">'+JSON.stringify(res,null,1)+'</pre>';
  document.body.appendChild(d);
},res);
await new Promise(r=>setTimeout(r,1500));
await page.screenshot({path:OUT+'/fix9-closeout-09-validation-error.png'});
console.log('saved');
await browser.close();
