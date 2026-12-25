import puppeteer from 'puppeteer';
import fs from 'fs';
const [, , stateFile, userId, newPass, shotPrefix] = process.argv;
const BASE = 'https://study-mirea389.cloudbpm.ru';
const state = JSON.parse(fs.readFileSync(stateFile, 'utf8'));
const browser = await puppeteer.launch({headless:true,args:['--no-sandbox','--disable-blink-features=AutomationControlled'],defaultViewport:{width:1600,height:1000}});
const page = await browser.newPage();
page.setDefaultTimeout(150000);
const posts=[];
page.on('request', r=>{ if(r.method()==='POST'){ try{posts.push({url:r.url().slice(0,160),body:(r.postData()||'').slice(0,2000)});}catch{}}});
await page.setCookie(...state.cookies);
await page.goto(BASE+'/Nui/ViewModule.aspx',{waitUntil:'domcontentloaded'});
await page.evaluate((e)=>{for(const {name,value} of e) localStorage.setItem(name,value)},state.origins[0].localStorage);
await page.reload({waitUntil:'domcontentloaded'});
await page.waitForFunction(()=>document.body.innerText.length>200,{timeout:150000});
await new Promise(r=>setTimeout(r,4000));
await page.evaluate((h)=>{location.hash=`#CardModuleV2/UserPageV2/edit/${h}`},userId);
await page.waitForFunction(()=>document.body.innerText.includes('Сбросить пароль'),{timeout:120000});
await new Promise(r=>setTimeout(r,9000));
// dump save button candidates with visibility/disabled
const btns = await page.evaluate(()=>[...document.querySelectorAll('[id*=SaveButton], .t-btn')].filter(e=>e.offsetWidth>0).map(e=>({id:e.id,cls:(e.className||'').toString().slice(0,90),txt:(e.innerText||'').trim().slice(0,40),dis:e.disabled||e.getAttribute('aria-disabled')})));
console.log('BTNS:',JSON.stringify(btns.filter(b=>/Сохран|Save/i.test(b.txt+b.id)),null,1));
// real trusted click on the save button wrapper
const sel = '[id="UserPageV2SaveButtonButton"]';
const ok = await page.$(sel);
console.log('save el found:',!!ok);
if(ok){
  await page.click(sel,{delay:80});
}
await new Promise(r=>setTimeout(r,12000));
// dump any dialogs/messages and field states
const diag = await page.evaluate(()=>{
  const msgs=[...document.querySelectorAll('.t-message,.message,[class*=error],[class*=valid],[class*=toast]')].filter(e=>e.offsetWidth>0&&(e.innerText||'').trim()).map(e=>(e.innerText||'').trim().slice(0,200));
  const pw=document.querySelector('#new-password-el');
  const dlg=[...document.querySelectorAll('[class*=dialog],[class*=modal],[role=dialog]')].filter(e=>e.offsetWidth>0).map(e=>(e.innerText||'').trim().slice(0,300));
  return {msgs:[...new Set(msgs)].slice(0,10), dlg:dlg.slice(0,5), pwVal:pw?pw.value.length:null, url:location.href};
});
console.log('DIAG:',JSON.stringify(diag,null,1));
fs.writeFileSync(shotPrefix+'-posts.json',JSON.stringify(posts,null,1));
const mut = posts.filter(p=>/UpdateQuery|InsertQuery|DeleteQuery|SaveCard|UserService|Save/i.test(p.url));
console.log('ALL POSTS:',posts.length,'MUT:',mut.length);
for(const m of mut) console.log(' *',m.url,'|',m.body.slice(0,400));
await page.screenshot({path:shotPrefix+'-final.png'});
await browser.close();
