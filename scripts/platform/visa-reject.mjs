import puppeteer from 'puppeteer';
import fs from 'fs';
const [, , stateFile, hash, shotPrefix, comment] = process.argv;
const BASE = 'https://study-mirea389.cloudbpm.ru';
const state = JSON.parse(fs.readFileSync(stateFile, 'utf8'));
const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox','--disable-blink-features=AutomationControlled','--window-size=1600,1000'], defaultViewport:{width:1600,height:1000}});
const page = await browser.newPage();
page.setDefaultTimeout(120000);
const reqs=[];
page.on('request', r => { const u=r.url(); if(/ServiceModel|DataService|rest\//.test(u) && r.method()==='POST') reqs.push({url:u.replace(BASE,''),body:(r.postData()||'').slice(0,600)}); });
page.on('response', async r => { const u=r.url(); if(/ServiceModel|DataService|rest\//.test(u) && r.request().method()==='POST'){ try{const t=await r.text(); reqs.push({resp:u.replace(BASE,'').slice(0,140),status:r.status(),body:t.slice(0,400)});}catch(e){} } });
await page.setCookie(...state.cookies);
await page.goto(BASE + '/Nui/ViewModule.aspx', { waitUntil: 'domcontentloaded' });
await page.evaluate((entries) => { for (const {name,value} of entries) localStorage.setItem(name,value); }, state.origins[0].localStorage);
await page.reload({ waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => document.body.innerText.length>100, { timeout: 120000 });
await new Promise(r=>setTimeout(r,5000));
await page.evaluate((h)=>{location.hash=h;}, hash);
await new Promise(r=>setTimeout(r,25000));
await page.evaluate(() => {
  const el=[...document.querySelectorAll('.ts-tabpanel-items li')].find(e=>(e.innerText||'').trim()==='Визы');
  if(el) el.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true}));
});
await page.waitForFunction(() => document.querySelector('.dashboard-container-item'), {timeout:60000}).catch(()=>{});
await new Promise(r=>setTimeout(r,3000));
const item = await page.evaluate(() => {
  const el=document.querySelector('.dashboard-container-item');
  if(!el) return null; const r=el.getBoundingClientRect(); return {x:r.x+r.width/2,y:r.y+r.height/2};
});
if(item) await page.mouse.click(item.x,item.y);
await new Promise(r=>setTimeout(r,9000));
await page.screenshot({path:shotPrefix+'-visa.png'});

const findPos = (t) => page.evaluate((target) => {
  const all=[...document.querySelectorAll('*')];
  const cand=all.filter(e=>{
    if(e.children.length>3) return false;
    const txt=(e.innerText||'').trim();
    if(txt!==target) return false;
    const r=e.getBoundingClientRect();
    return r.width>10 && r.height>10 && r.top>=0 && r.top<innerHeight;
  });
  if(!cand.length) return null;
  cand.sort((a,b)=>{const ra=a.getBoundingClientRect(),rb=b.getBoundingClientRect();return ra.width*ra.height-rb.width*rb.height;});
  let el=cand[0];
  for(let i=0;i<6 && el;i++){
    const tag=(el.tagName||'').toLowerCase();
    const cls=(el.className||'').toString();
    if(tag==='button'||tag==='a'||/btn|button/i.test(cls)) break;
    el=el.parentElement;
  }
  const r=(el||cand[0]).getBoundingClientRect();
  return {x:r.x+r.width/2,y:r.y+r.height/2,tag:(el||cand[0]).tagName,cls:((el||cand[0]).className||'').toString().slice(0,120)};
}, t);

// click Отклонить
let pos = await findPos('Отклонить');
console.log('reject btn:',JSON.stringify(pos));
if(pos){ await page.mouse.click(pos.x,pos.y); }
await new Promise(r=>setTimeout(r,6000));
await page.screenshot({path:shotPrefix+'-after-reject-click.png'});

// dump dialogs/fields that appeared
const dlg = await page.evaluate(() => {
  const vis=e=>{const r=e.getBoundingClientRect();return r.width>10&&r.height>10&&e.offsetWidth>0;};
  const fields=[...document.querySelectorAll('textarea,input[type=text],input:not([type])')].filter(vis).map(e=>({tag:e.tagName,id:e.id||'',ph:e.placeholder||'',cls:(e.className||'').toString().slice(0,80),val:(e.value||'').slice(0,50)}));
  const btns=[...document.querySelectorAll('*')].filter(e=>{const t=(e.innerText||'').trim();return ['Отклонить','Утвердить','ОК','Да','Нет','Отмена','Сохранить','Подтвердить'].includes(t)&&e.children.length<4&&vis(e);}).map(e=>{const r=e.getBoundingClientRect();return {t:(e.innerText||'').trim(),x:r.x+r.width/2,y:r.y+r.height/2,tag:e.tagName}});
  const modal=[...document.querySelectorAll('.modal-box,.t-modal,.popup-box,[class*=modal],[class*=popup]')].filter(vis).map(e=>(e.innerText||'').replace(/\s+/g,' ').slice(0,300));
  return {fields,btns,modal,text:(document.body.innerText||'').replace(/\s+/g,' ').slice(0,3000)};
});
fs.writeFileSync(shotPrefix+'-dialog.json',JSON.stringify(dlg,null,1));
console.log('DIALOG fields:',JSON.stringify(dlg.fields));
console.log('DIALOG btns:',JSON.stringify(dlg.btns));
console.log('DIALOG modal:',JSON.stringify(dlg.modal));
console.log('TEXT:',dlg.text.slice(0,1500));

// if comment field found and comment arg provided, fill it
if(comment && dlg.fields.length){
  const filled = await page.evaluate((c)=>{
    const vis=e=>{const r=e.getBoundingClientRect();return r.width>10&&r.height>10&&e.offsetWidth>0;};
    const areas=[...document.querySelectorAll('textarea')].filter(vis);
    const inputs=[...document.querySelectorAll('input[type=text],input:not([type])')].filter(vis).filter(e=>!/LookupEdit|command|t-comp/.test(e.id||''));
    const el=areas[0]||inputs[inputs.length-1];
    if(!el) return null;
    el.focus(); el.value=c;
    el.dispatchEvent(new Event('input',{bubbles:true}));
    el.dispatchEvent(new Event('change',{bubbles:true}));
    el.dispatchEvent(new KeyboardEvent('keyup',{bubbles:true}));
    return {id:el.id,tag:el.tagName};
  }, comment);
  console.log('filled:',JSON.stringify(filled));
  await new Promise(r=>setTimeout(r,1000));
  await page.screenshot({path:shotPrefix+'-comment-filled.png'});
  // click confirm-ish button
  for(const t of ['Отклонить','ОК','Да','Подтвердить']){
    pos = await findPos(t);
    if(pos){ console.log('confirm',t,JSON.stringify(pos)); await page.mouse.click(pos.x,pos.y); await new Promise(r=>setTimeout(r,5000)); break; }
  }
}
await new Promise(r=>setTimeout(r,parseInt(process.argv[6]||'20')*1000));
await page.screenshot({path:shotPrefix+'-final.png'});
const dump=await page.evaluate(()=>({url:location.href,text:(document.body.innerText||'').replace(/\s+/g,' ').slice(0,4000)}));
fs.writeFileSync(shotPrefix+'-final.json',JSON.stringify(dump,null,1));
console.log('FINAL TEXT:',dump.text.slice(0,1500));
fs.writeFileSync(shotPrefix+'-reqs.json',JSON.stringify(reqs.slice(-80),null,1));
await browser.close();
