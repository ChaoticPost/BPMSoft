import puppeteer from 'puppeteer';
import fs from 'fs';
const state=JSON.parse(fs.readFileSync('/tmp/bpmsoft-supervisor.state.json','utf8'));
const BASE='https://study-mirea389.cloudbpm.ru';
const SECTION=process.argv[2]||'ContactSection';
const browser=await puppeteer.launch({headless:true,args:['--no-sandbox','--disable-blink-features=AutomationControlled','--window-size=1600,1000'],defaultViewport:{width:1600,height:1000}});
const page=await browser.newPage(); page.setDefaultTimeout(120000);
page.on('pageerror',e=>console.log('PAGE_ERR:',(''+e).slice(0,250)));
await page.setCookie(...state.cookies);
await page.goto(BASE+'/Nui/ViewModule.aspx',{waitUntil:'domcontentloaded'});
await page.evaluate((e)=>{for(const {name,value} of e)localStorage.setItem(name,value)},state.origins[0].localStorage);
await page.reload({waitUntil:'domcontentloaded'});
await page.waitForFunction(()=>document.body.innerText.length>200,{timeout:120000});
await new Promise(r=>setTimeout(r,5000));
await page.evaluate(s=>{location.hash='#SectionModuleV2/'+s},SECTION);
await new Promise(r=>setTimeout(r,14000));
// open grid view + filter panel
await page.evaluate(()=>{const b=document.getElementById('view-button-GridDataView-wrapperEl');b&&b.dispatchEvent(new MouseEvent('click',{bubbles:true}));});
await new Promise(r=>setTimeout(r,6000));
let ph=await page.evaluate(()=>{const e=document.getElementById('filteredit');return e?e.offsetHeight:0;});
if(ph<100){
  const pos=await page.evaluate(()=>{const b=document.querySelector('[data-item-marker="filterButton"]');if(!b||!b.offsetWidth)return null;const r=b.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};});
  if(pos){await page.mouse.click(pos.x,pos.y);await new Promise(r=>setTimeout(r,2500));
  const mi=await page.evaluate(()=>{const items=Array.from(document.querySelectorAll('.menu-wrap li')).filter(li=>li.offsetWidth&&li.offsetHeight);const it=items.find(e=>(e.innerText||'').includes('Добавить условие'));if(!it)return null;const r=it.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};});
  if(mi){await page.mouse.click(mi.x,mi.y);await new Promise(r=>setTimeout(r,6000));}}
}
// add condition: pick first available column
const c=await page.evaluate(()=>{const el=document.querySelector('.filteredit-group-rules-add');if(!el)return null;el.scrollIntoView({block:'center'});const r=el.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};});
if(!c){console.log('NO ADD BTN, panel h=',ph);await browser.close();process.exit(0);}
await page.mouse.click(c.x,c.y);
await new Promise(r=>setTimeout(r,3000));
const cb=await page.evaluate(()=>{const el=document.getElementById('itemComboBox-el');if(!el)return null;const r=el.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};});
if(!cb){console.log('NO COMBO - modal did not open');await browser.close();process.exit(0);}
await page.mouse.click(cb.x,cb.y);
await new Promise(r=>setTimeout(r,2000));
await page.keyboard.type('Имя',{delay:40});
await new Promise(r=>setTimeout(r,2500));
const target=await page.evaluate(()=>{
  const items=Array.from(document.querySelectorAll('.listview li'));
  const it=items.find(e=>e.getBoundingClientRect().width>0&&(e.innerText||'').trim().length>0&&(e.innerText||'').trim().length<40);
  if(!it)return null;const r=it.getBoundingClientRect();return {txt:(it.innerText||'').trim(),x:r.x+r.width/2,y:r.y+r.height/2};
});
console.log('PICK:',JSON.stringify(target));
if(target){await page.mouse.click(target.x,target.y);await new Promise(r=>setTimeout(r,1500));}
const sel=await page.evaluate(()=>{const el=document.querySelector('[data-item-marker="select-button"]');if(!el)return null;const r=el.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};});
if(sel){await page.mouse.click(sel.x,sel.y);await new Promise(r=>setTimeout(r,2500));}
await new Promise(r=>setTimeout(r,5000));
const st=await page.evaluate(()=>{
  const rule=document.querySelector('.filteredit-rule');
  if(!rule)return {rule:false};
  const vr=rule.querySelector('.filteredit-rule-right');
  const r=vr?vr.getBoundingClientRect():null;
  return {rule:true,html:rule.outerHTML.slice(0,900),valRect:r?[r.x|0,r.y|0,r.width|0,r.height|0]:null};
});
console.log('RULE STATE:',JSON.stringify(st,null,1).slice(0,2500));
if(st.rule&&st.valRect){
  await page.mouse.click(st.valRect[0]+st.valRect[2]/2,st.valRect[1]+st.valRect[3]/2);
  await new Promise(r=>setTimeout(r,2500));
  const after=await page.evaluate(()=>{
    const fe=document.getElementById('filteredit');
    const inps=Array.from(fe.querySelectorAll('input,textarea')).filter(e=>{const r=e.getBoundingClientRect();return r.width>15&&r.height>10&&!e.classList.contains('t-checkboxedit');}).length;
    const pop=Array.from(document.querySelectorAll('[class*=datepicker],[class*=calendar],[class*=popup],[class*=dropdown-list]')).filter(e=>{const r=e.getBoundingClientRect();return r.width>30&&r.height>30;}).length;
    return {inps,pop,ruleHtml:(document.querySelector('.filteredit-rule')||{outerHTML:''}).outerHTML.slice(0,700)};
  });
  console.log('AFTER VALUE CLICK:',JSON.stringify(after,null,1).slice(0,2500));
}
await page.screenshot({path:'/tmp/filterstd.png'});
await browser.close();
