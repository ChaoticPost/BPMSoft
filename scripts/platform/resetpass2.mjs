import puppeteer from 'puppeteer';
import fs from 'fs';
const [, , stateFile, userId, newPass, shotPrefix] = process.argv;
const BASE = 'https://study-mirea389.cloudbpm.ru';
const state = JSON.parse(fs.readFileSync(stateFile, 'utf8'));
const browser = await puppeteer.launch({headless:true,args:['--no-sandbox','--disable-blink-features=AutomationControlled'],defaultViewport:{width:1600,height:1000}});
const page = await browser.newPage();
page.setDefaultTimeout(150000);
const posts=[];
page.on('request', r=>{ if(/DataService|ServiceModel/.test(r.url())&&r.method()==='POST'){ try{posts.push({url:r.url().slice(0,140),body:(r.postData()||'').slice(0,1500)});}catch{}}});
await page.setCookie(...state.cookies);
await page.goto(BASE+'/Nui/ViewModule.aspx',{waitUntil:'domcontentloaded'});
await page.evaluate((e)=>{for(const {name,value} of e) localStorage.setItem(name,value)},state.origins[0].localStorage);
await page.reload({waitUntil:'domcontentloaded'});
await page.waitForFunction(()=>document.body.innerText.length>200,{timeout:150000});
await new Promise(r=>setTimeout(r,4000));
await page.evaluate((h)=>{location.hash=`#CardModuleV2/UserPageV2/edit/${h}`},userId);
await page.waitForFunction(()=>document.body.innerText.includes('Сбросить пароль'),{timeout:120000});
await new Promise(r=>setTimeout(r,8000));
// dump auth tab state: checkboxes, radio, disabled attrs
const st = await page.evaluate(()=>{
  const q=s=>document.querySelector(s);
  const pw=q('#new-password-el'), pc=q('#new-password-confirmation-el');
  const cb=q('#UserPageV2ForceChangePasswordCheckBoxEdit-el');
  const radio=q('#UserPageV2AuthFormRadioButton-el');
  const ldap=q('#UserPageV2AuthLDAPRadioButton-el');
  return {pw:pw?{dis:pw.disabled,ro:pw.readOnly,vis:!!pw.offsetWidth}:null, pc:pc?{dis:pc.disabled,ro:pc.readOnly,vis:!!pc.offsetWidth}:null,
    cb:cb?{checked:cb.checked,dis:cb.disabled}:null, radio:radio?{checked:radio.checked}:null, ldap:ldap?{checked:ldap.checked}:null,
    pwParentCls: pw? (pw.closest('div[class*=control],div[class*=editor],div')?.className||'').slice(0,120):null};
});
console.log('STATE:',JSON.stringify(st,null,1));
// type real keystrokes
await page.click('#new-password-el',{clickCount:3});
await page.type('#new-password-el',newPass,{delay:30});
await page.click('#new-password-confirmation-el',{clickCount:3});
await page.type('#new-password-confirmation-el',newPass,{delay:30});
await new Promise(r=>setTimeout(r,800));
const vals = await page.evaluate(()=>({v1:document.querySelector('#new-password-el')?.value, v2:document.querySelector('#new-password-confirmation-el')?.value}));
console.log('typed vals len:', vals.v1?.length, vals.v2?.length);
await page.screenshot({path:shotPrefix+'-typed.png'});
// find and click Сохранить button precisely (orange action button in card header)
const clicked = await page.evaluate(()=>{
  const cands=[...document.querySelectorAll('.actions-button-margin-right, [class*=actions-button], button, span.t-btn-wrapper')];
  const el=cands.find(e=>(e.innerText||'').trim()==='Сохранить'&&e.offsetWidth>0);
  if(!el) return null;
  el.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true}));
  return {cls:(el.className||'').toString().slice(0,100), id:el.id};
});
console.log('save:',JSON.stringify(clicked));
await new Promise(r=>setTimeout(r,10000));
await page.screenshot({path:shotPrefix+'-after.png'});
const aft = await page.evaluate(()=>({url:location.href,text:(document.body.innerText||'').replace(/\s+/g,' ').slice(0,2000)}));
console.log('URL:',aft.url); console.log('TEXT:',aft.text.slice(0,600));
fs.writeFileSync(shotPrefix+'-posts.json',JSON.stringify(posts.slice(-40),null,1));
const mut = posts.filter(p=>/Update|Insert|Save|Delete/.test(p.url));
console.log('MUTATING POSTS:',mut.length);
for(const m of mut) console.log(' *',m.url,'|',m.body.slice(0,300));
await browser.close();
