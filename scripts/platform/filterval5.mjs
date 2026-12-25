import puppeteer from 'puppeteer';
import fs from 'fs';
const state=JSON.parse(fs.readFileSync('/tmp/bpmsoft-supervisor.state.json','utf8'));
const BASE='https://study-mirea389.cloudbpm.ru';
const browser=await puppeteer.launch({headless:true,args:['--no-sandbox','--disable-blink-features=AutomationControlled','--window-size=1600,1000'],defaultViewport:{width:1600,height:1000}});
const page=await browser.newPage(); page.setDefaultTimeout(120000);
page.on('console',m=>{const t=m.type();if(t==='error'||t==='warning')console.log('CON['+t+']:',m.text().slice(0,250));});
page.on('pageerror',e=>console.log('PAGE_ERR:',(''+e).slice(0,300)));
page.on('requestfailed',r=>console.log('REQFAIL:',r.url().slice(-80)));
await page.setCookie(...state.cookies);
await page.goto(BASE+'/Nui/ViewModule.aspx',{waitUntil:'domcontentloaded'});
await page.evaluate((e)=>{for(const {name,value} of e)localStorage.setItem(name,value)},state.origins[0].localStorage);
await page.reload({waitUntil:'domcontentloaded'});
await page.waitForFunction(()=>document.body.innerText.length>200,{timeout:120000});
await new Promise(r=>setTimeout(r,5000));
await page.evaluate(()=>{location.hash='#SectionModuleV2/ChuPromoCohortStat7386c037Section'});
await page.waitForFunction(()=>{const e=document.getElementById('filteredit');return e&&e.offsetHeight>100;},{timeout:60000}).catch(()=>{});
await new Promise(r=>setTimeout(r,8000));
let ph=await page.evaluate(()=>{const e=document.getElementById('filteredit');return e?e.offsetHeight:0;});
if(ph<100){
  const pos=await page.evaluate(()=>{const b=document.querySelector('[data-item-marker="filterButton"]');if(!b||!b.offsetWidth)return null;const r=b.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};});
  await page.mouse.click(pos.x,pos.y);await new Promise(r=>setTimeout(r,2500));
  const mi=await page.evaluate(()=>{const items=Array.from(document.querySelectorAll('.menu-wrap li')).filter(li=>li.offsetWidth&&li.offsetHeight);const it=items.find(e=>(e.innerText||'').includes('Добавить условие'));if(!it)return null;const r=it.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};});
  if(mi){await page.mouse.click(mi.x,mi.y);await new Promise(r=>setTimeout(r,6000));}
}
const c=await page.evaluate(()=>{const el=document.querySelector('.filteredit-group-rules-add');el.scrollIntoView({block:'center'});const r=el.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};});
await page.mouse.click(c.x,c.y);
await new Promise(r=>setTimeout(r,3000));
const cb=await page.evaluate(()=>{const el=document.getElementById('itemComboBox-el');if(!el)return null;const r=el.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};});
await page.mouse.click(cb.x,cb.y);
await new Promise(r=>setTimeout(r,2000));
await page.keyboard.type('Месяц когорты',{delay:40});
await new Promise(r=>setTimeout(r,2500));
const target=await page.evaluate(()=>{
  const items=Array.from(document.querySelectorAll('.listview li'));
  const it=items.find(e=>(e.innerText||'').trim()==='Месяц когорты'&&e.getBoundingClientRect().width>0);
  if(!it)return null;const r=it.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};
});
if(target){await page.mouse.click(target.x,target.y);await new Promise(r=>setTimeout(r,1500));}
const sel=await page.evaluate(()=>{const el=document.querySelector('[data-item-marker="select-button"]');if(!el)return null;const r=el.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};});
if(sel){await page.mouse.click(sel.x,sel.y);await new Promise(r=>setTimeout(r,2500));}
console.log('rule added, waiting 8s for lazy init...');
await new Promise(r=>setTimeout(r,8000));
// instrument
await page.evaluate(()=>{
  window.__mut=[];
  const fe=document.getElementById('filteredit');
  const obs=new MutationObserver(ms=>{ms.forEach(m=>{
    if(m.addedNodes.length||m.removedNodes.length){
      const cn=(m.target.className||'').toString().slice(0,40);
      window.__mut.push('M+'+m.addedNodes.length+'-R'+m.removedNodes.length+'@'+cn);
    }
  })});
  obs.observe(fe,{childList:true,subtree:true});
});
// try clicking rule-left (column name) FIRST to activate rule
const rl=await page.evaluate(()=>{const el=document.querySelector('.filteredit-rule-left');if(!el)return null;el.scrollIntoView({block:'center'});const r=el.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};});
if(rl){await page.mouse.click(rl.x,rl.y);await new Promise(r=>setTimeout(r,1500));console.log('clicked rule-left');}
const mut1=await page.evaluate(()=>window.__mut.slice());
console.log('mut after rule-left:',JSON.stringify(mut1.slice(0,20)));
// now click value
const vr=await page.evaluate(()=>{const el=document.querySelector('.filteredit-rule-right');if(!el)return null;el.scrollIntoView({block:'center'});const r=el.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};});
if(vr){await page.mouse.click(vr.x,vr.y);await new Promise(r=>setTimeout(r,3000));}
const mut2=await page.evaluate(()=>window.__mut.slice());
console.log('mut after value:',JSON.stringify(mut2.slice(0,30)));
const st=await page.evaluate(()=>{
  const fe=document.getElementById('filteredit');
  const inps=Array.from(fe.querySelectorAll('input,textarea')).filter(e=>{const r=e.getBoundingClientRect();return r.width>15&&r.height>10&&!e.classList.contains('t-checkboxedit');}).map(e=>({cls:(e.className||'').toString().slice(0,50),ph:e.placeholder||''}));
  const ruleHtml=document.querySelector('.filteredit-rule')?document.querySelector('.filteredit-rule').outerHTML.slice(0,1200):'';
  return {inps,ruleHtml:ruleHtml.slice(0,1200)};
});
console.log(JSON.stringify(st,null,1).slice(0,4000));
await page.screenshot({path:'/tmp/filterval5.png'});
await browser.close();
