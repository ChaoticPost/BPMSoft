import puppeteer from 'puppeteer';
import fs from 'fs';
const [, , stateFile, userId, newPass, shotPrefix] = process.argv;
const BASE = 'https://study-mirea389.cloudbpm.ru';
const state = JSON.parse(fs.readFileSync(stateFile, 'utf8'));
const browser = await puppeteer.launch({headless:true,args:['--no-sandbox','--disable-blink-features=AutomationControlled'],defaultViewport:{width:1600,height:1000}});
const page = await browser.newPage();
page.setDefaultTimeout(150000);
const posts=[];
page.on('request', r=>{ if(r.method()==='POST'){ try{posts.push({url:r.url().slice(0,160),body:(r.postData()||'').slice(0,3000)});}catch{}}});
page.on('console', m=>{ const t=m.text(); if(/error|fail|valid/i.test(t)) console.log('CON:',t.slice(0,200)); });
await page.setCookie(...state.cookies);
await page.goto(BASE+'/Nui/ViewModule.aspx',{waitUntil:'domcontentloaded'});
await page.evaluate((e)=>{for(const {name,value} of e) localStorage.setItem(name,value)},state.origins[0].localStorage);
await page.reload({waitUntil:'domcontentloaded'});
await page.waitForFunction(()=>document.body.innerText.length>200,{timeout:150000});
await new Promise(r=>setTimeout(r,5000));
await page.evaluate((h)=>{location.hash=`#CardModuleV2/UserPageV2/edit/${h}`},userId);
await page.waitForFunction(()=>document.body.innerText.includes('Сбросить пароль'),{timeout:120000});
await new Promise(r=>setTimeout(r,10000));
// list ALL visible buttons/links with text
const allBtns = await page.evaluate(()=>[...document.querySelectorAll('button,a,span,div')].filter(e=>e.offsetWidth>0&&e.offsetHeight>0&&(e.innerText||'').trim().length<30).map(e=>({tag:e.tagName,id:e.id||'',cls:(e.className||'').toString().slice(0,70),txt:(e.innerText||'').trim()})).filter(b=>/Сохран|Отмена|Удалить|Save/i.test(b.txt)));
console.log('SAVE-CANDS:',JSON.stringify(allBtns.slice(0,20)));
// type into password fields via real keyboard
const pw = await page.$('#new-password-el'), pc = await page.$('#new-password-confirmation-el');
console.log('fields:',!!pw,!!pc);
if(pw){ await pw.click({clickCount:3}); await pw.type(newPass,{delay:25}); }
if(pc){ await pc.click({clickCount:3}); await pc.type(newPass,{delay:25}); }
await new Promise(r=>setTimeout(r,500));
// blur to empty area
await page.mouse.click(400,300);
await new Promise(r=>setTimeout(r,3000));
let midPosts = posts.length;
console.log('posts after type+blur:',midPosts);
for(const p of posts.slice(-8)) console.log('  P:',p.url.slice(0,110));
// now find save button again and click via trusted click
const btnInfo = await page.evaluate(()=>{
  const els=[...document.querySelectorAll('[id*=SaveButton],[id*=save],[class*=save-btn]')].filter(e=>e.offsetWidth>0);
  return els.map(e=>({tag:e.tagName,id:e.id,cls:(e.className||'').toString().slice(0,80),txt:(e.innerText||'').trim().slice(0,30),r:e.getBoundingClientRect()}));
});
console.log('SAVE-ELS:',JSON.stringify(btnInfo.map(b=>({id:b.id,tag:b.tag,txt:b.txt,x:Math.round(b.r.x),y:Math.round(b.r.y)}))));
const target = btnInfo.find(b=>/Save/i.test(b.id)) || btnInfo[0];
if(target){
  await page.mouse.click(Math.round(target.r.x+target.r.width/2), Math.round(target.r.y+target.r.height/2));
  console.log('clicked at',Math.round(target.r.x+target.r.width/2),Math.round(target.r.y+target.r.height/2),target.id);
}
await new Promise(r=>setTimeout(r,12000));
const diag = await page.evaluate(()=>{
  const msgs=[...document.querySelectorAll('*')].filter(e=>e.offsetWidth>0&&e.children.length===0&&/ошиб|error|неверн|обязат|password|парол/i.test(e.innerText||'')).map(e=>(e.innerText||'').trim().slice(0,150));
  const pw2=document.querySelector('#new-password-el');
  return {msgs:[...new Set(msgs)].slice(0,12), pwLen:pw2?pw2.value.length:null, url:location.href.slice(-60)};
});
console.log('DIAG:',JSON.stringify(diag));
const mut=posts.filter(p=>/UpdateQuery|InsertQuery|DeleteQuery|FindDuplicates|Save/i.test(p.url));
console.log('MUT POSTS:',mut.length);
for(const m of mut) console.log(' *',m.url.slice(0,120),'|',m.body.slice(0,500).replace(/\s+/g,' '));
fs.writeFileSync(shotPrefix+'-posts.json',JSON.stringify(posts,null,1));
await page.screenshot({path:shotPrefix+'-final.png'});
await browser.close();
