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
  // fill login
  await page.evaluate((u,p)=>{
    const set=(id,v)=>{const el=document.getElementById(id);if(!el)return 'no '+id;const d=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set;d.call(el,v);el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}));el.dispatchEvent(new Event('blur',{bubbles:true}));};
    set('loginEdit-el',u);set('passwordEdit-el',p);
  },user,pw[user]);
  await new Promise(r=>setTimeout(r,800));
  await page.evaluate(()=>{const b=document.getElementById('t-comp14-textEl');if(b)b.dispatchEvent(new MouseEvent('click',{bubbles:true}));});
  await new Promise(r=>setTimeout(r,15000));
  const logged=await page.evaluate(()=>({hash:location.hash,loginGone:!document.getElementById('loginEdit-el'),txt:document.body.innerText.slice(0,150)}));
  console.log(user,'login:',JSON.stringify(logged).slice(0,250));
  if(logged.loginGone){
    // run the direct query in this session and render result
    const qres=await page.evaluate(async()=>{
      const out={};
      try{
        const csrf=(document.cookie.match(/BPMCSRF=([^;]+)/)||[])[1]||'';
        const h={'BPMCSRF':decodeURIComponent(csrf),'ForceUseSession':'true','Accept':'application/json;odata=verbose'};
        const base='/0/ServiceModel/EntityDataService.svc/';
        const r=await fetch(base+'ChuPromoCohortStatCollection?$select=Id&$top=10',{headers:h,credentials:'include'});
        out.odata_http=r.status;
        try{const d=await r.json();out.odata_rows=(d.value||[]).length;}catch(e){out.odata_rows='non-json:'+ (await r.text?.()||'').slice(0,80);}
        // also SelectQuery
        const body={rootSchemaName:'ChuPromoCohortStat',operationType:0,rowCount:10,rowsOffset:0,isPageable:true,
          columns:{items:{i:{expression:{expressionType:0,columnPath:'Id'}}}},
          filters:{filterType:6,logicalOperation:0,isEnabled:true,items:{}}};
        const r2=await fetch('/0/DataService/json/SyncReply/SelectQuery',{method:'POST',headers:{...h,'Content-Type':'application/json; charset=utf-8'},body:JSON.stringify(body),credentials:'include'});
        const d2=await r2.json();out.select_rows=(d2.rows||[]).length;out.select_success=d2.success;
      }catch(e){out.error=e.message;}
      return out;
    });
    console.log(user,'query:',JSON.stringify(qres));
    // render result overlay
    await page.evaluate((res)=>{
      const d=document.createElement('div');
      d.style.cssText='position:fixed;top:60px;left:340px;z-index:99999;background:#fff;border:2px solid #2e7d32;padding:16px;font:13px monospace;max-width:900px;box-shadow:0 4px 20px rgba(0,0,0,.3);';
      d.innerHTML='<b>Прямой запрос ChuPromoCohortStat от сеанса '+(window.__user||'')+'</b><pre style="margin:8px 0;white-space:pre-wrap">'+JSON.stringify(res,null,1)+'</pre>';
      document.body.appendChild(d);
    },qres);
    await new Promise(r=>setTimeout(r,1500));
    await page.screenshot({path:OUT+'/'+cfg.q});
    console.log(user,'shot saved');
    // dashboard session shot for owner/employee
    if(cfg.dash){
      await page.evaluate(()=>{location.hash='#DashboardsModule'});
      await new Promise(r=>setTimeout(r,14000));
      await page.screenshot({path:OUT+'/'+cfg.dash});
      console.log(user,'dash shot saved');
    }
  }
  await browser.close();
}
