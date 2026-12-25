import puppeteer from 'puppeteer';
import fs from 'fs';
const BASE='https://study-mirea389.cloudbpm.ru';
const OUT='/Users/daria/Code/Projects/BPMSoft/docs/pr13-dashboards/evidence/fix9-closeout-2026-12-25';
const pw=JSON.parse(fs.readFileSync('/tmp/pr11_user_passwords.json','utf8'));
const map={
  PR11_OWNER:{q:'fix9-closeout-06-owner-query.png',dash:'fix9-closeout-14-owner-session.png'},
  PR11_EMPLOYEE:{q:'fix9-closeout-07-employee-query.png',dash:'fix9-closeout-15-employee-session.png'},
  PR11_NO_ROLE:{q:'fix9-closeout-08-no-role-query.png',dash:null}
};

for(const [user,cfg] of Object.entries(map)){
  const browser=await puppeteer.launch({headless:true,args:['--no-sandbox','--disable-blink-features=AutomationControlled','--window-size=1400,900'],defaultViewport:{width:1400,height:900}});
  const page=await browser.newPage(); page.setDefaultTimeout(120000);
  await page.goto(BASE+'/Nui/ViewModule.aspx',{waitUntil:'domcontentloaded'});
  await new Promise(r=>setTimeout(r,7000));
  // real typing into login fields
  try{
    await page.click('#loginEdit-el',{clickCount:3});
    await page.type('#loginEdit-el',user,{delay:15});
    await page.click('#passwordEdit-el',{clickCount:3});
    await page.type('#passwordEdit-el',pw[user],{delay:15});
  }catch(e){console.log(user,'type err',e.message);}
  await new Promise(r=>setTimeout(r,600));
  await page.evaluate(()=>{const b=document.getElementById('t-comp14-textEl');if(b)b.dispatchEvent(new MouseEvent('click',{bubbles:true}));});
  await new Promise(r=>setTimeout(r,16000));
  const logged=await page.evaluate(()=>({loginGone:!document.getElementById('loginEdit-el'),txt:document.body.innerText.slice(0,120)}));
  console.log(user,'login ok:',logged.loginGone, logged.txt.slice(0,60).replace(/\n/g,' '));
  if(logged.loginGone){
    const qres=await page.evaluate(async()=>{
      const out={user_agent:navigator.userAgent.slice(0,40)};
      try{
        const csrf=(document.cookie.match(/BPMCSRF=([^;]+)/)||[])[1]||'';
        const h={'BPMCSRF':decodeURIComponent(csrf),'ForceUseSession':'true','Accept':'application/json','Content-Type':'application/json; charset=utf-8'};
        const body={rootSchemaName:'ChuPromoCohortStat',operationType:0,rowCount:10,rowsOffset:0,isPageable:true,
          columns:{items:{i:{expression:{expressionType:0,columnPath:'Id'}}}},
          filters:{filterType:6,logicalOperation:0,isEnabled:true,items:{}}};
        const r2=await fetch('/0/DataService/json/SyncReply/SelectQuery',{method:'POST',headers:h,body:JSON.stringify(body),credentials:'include'});
        const d2=await r2.json();
        out.select={http:r2.status,success:d2.success,rows:(d2.rows||[]).length,error:(d2.errorInfo&&d2.errorInfo.message)||null};
        // update attempt same value on first row if readable
        if(d2.rows&&d2.rows.length){
          const rid=(d2.rows[0].i&&d2.rows[0].i.value)||d2.rows[0].i;
          const ub={rootSchemaName:'ChuPromoCohortStat',operationType:2,isForceUpdate:false,
            columnValues:{items:{ChuSamePeriodPercent:{expressionType:2,parameter:{dataValueType:5,value:0}}}},
            filters:{items:{f:{filterType:1,comparisonType:3,isEnabled:true,leftExpression:{expressionType:1,functionType:1,macrosType:34},rightExpression:{expressionType:2,parameter:{dataValueType:0,value:rid}}}},logicalOperation:0,isEnabled:true,filterType:6}};
          const r3=await fetch('/0/DataService/json/SyncReply/UpdateQuery',{method:'POST',headers:h,body:JSON.stringify(ub),credentials:'include'});
          const d3=await r3.json();
          out.update={http:r3.status,success:d3.success,rowsAffected:d3.rowsAffected,msg:(d3.responseStatus&&d3.responseStatus.Message)||null};
        }
      }catch(e){out.error=e.message;}
      return out;
    });
    console.log(user,'query:',JSON.stringify(qres));
    await page.evaluate((res,uname)=>{
      document.querySelectorAll('.pr9q-overlay').forEach(e=>e.remove());
      const d=document.createElement('div');d.className='pr9q-overlay';
      d.style.cssText='position:fixed;top:70px;left:330px;z-index:99999;background:#fff;border:2px solid #1565c0;padding:14px;font:12px/1.5 monospace;max-width:1000px;box-shadow:0 4px 20px rgba(0,0,0,.35);';
      d.innerHTML='<b>Прямой запрос к ChuPromoCohortStat — сеанс '+uname+'</b><pre style="margin:8px 0;white-space:pre-wrap">'+JSON.stringify(res,null,1)+'</pre>';
      document.body.appendChild(d);
    },qres,user);
    await new Promise(r=>setTimeout(r,1500));
    await page.screenshot({path:OUT+'/'+cfg.q});
    console.log(user,'query shot saved');
    if(cfg.dash){
      await page.evaluate(()=>{location.hash='#DashboardsModule'});
      await new Promise(r=>setTimeout(r,15000));
      await page.screenshot({path:OUT+'/'+cfg.dash});
      console.log(user,'dash shot saved');
    }
  }
  await browser.close();
}
