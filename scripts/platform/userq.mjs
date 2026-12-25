import puppeteer from 'puppeteer';
import fs from 'fs';
const BASE='https://study-mirea389.cloudbpm.ru';
const OUT='/Users/daria/Code/Projects/BPMSoft/docs/pr13-dashboards/evidence/fix9-closeout-2026-12-25';
const pw=JSON.parse(fs.readFileSync('/tmp/pr11_user_passwords.json','utf8'));
const map={PR11_OWNER:'fix9-closeout-06-owner-query.png',PR11_EMPLOYEE:'fix9-closeout-07-employee-query.png',PR11_NO_ROLE:'fix9-closeout-08-no-role-query.png'};

// login via API to get cookies
async function apiCookies(user,pass){
  const r=await fetch(BASE+'/ServiceModel/AuthService.svc/Login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({UserName:user,UserPassword:pass})});
  const j=await r.json();
  const setc=r.headers.get('set-cookie')||'';
  // fetch doesn't expose multiple cookies well; use raw? fallback: return body
  return {ok:j.Code===0,body:j,setCookie:setc};
}

for(const [user,file] of Object.entries(map)){
  const browser=await puppeteer.launch({headless:true,args:['--no-sandbox','--disable-blink-features=AutomationControlled','--window-size=1400,900'],defaultViewport:{width:1400,height:900}});
  const page=await browser.newPage(); page.setDefaultTimeout(120000);
  // do real UI login
  await page.goto(BASE+'/Nui/ViewModule.aspx',{waitUntil:'domcontentloaded'});
  await new Promise(r=>setTimeout(r,4000));
  // find login form
  const loginRes=await page.evaluate(async(u,p)=>{
    // try standard login inputs
    const userInp=document.querySelector('input[name*=user i],input[id*=user i],input[type=text]');
    const passInp=document.querySelector('input[type=password]');
    if(!userInp||!passInp)return 'noform';
    const set=(el,v)=>{const d=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set;d.call(el,v);el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}));};
    set(userInp,u);set(passInp,p);
    const btn=document.querySelector('button[type=submit],input[type=submit],button');
    if(btn)btn.click();
    return 'submitted';
  },user,pw[user]);
  console.log(user,'login form:',loginRes);
  await new Promise(r=>setTimeout(r,12000));
  // check if logged in (not on login page)
  const state=await page.evaluate(()=>({hash:location.hash,hasLogout:document.body.innerText.includes('Выйти')||!!document.querySelector('[class*=logout],[class*=user-profile]'),txt:document.body.innerText.slice(0,200)}));
  console.log(user,'after login:',JSON.stringify(state).slice(0,300));
  await browser.close();
}
