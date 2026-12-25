import puppeteer from 'puppeteer';
import fs from 'fs';
const state=JSON.parse(fs.readFileSync('/tmp/bpmsoft-supervisor.state.json','utf8'));
const BASE='https://study-mirea389.cloudbpm.ru';
const OUT='/Users/daria/Code/Projects/BPMSoft/docs/pr13-dashboards/evidence/fix9-closeout-2026-12-25';
const browser=await puppeteer.launch({headless:true,args:['--no-sandbox','--disable-blink-features=AutomationControlled','--window-size=1600,1000'],defaultViewport:{width:1600,height:1000}});
const page=await browser.newPage(); page.setDefaultTimeout(120000);
const netlog=[];
page.on('response',async(res)=>{const u=res.url();const ct=res.headers()['content-type']||'';
  if(/json|text/i.test(ct)&&!/\.(js|css|png|svg|woff)/i.test(u)){try{const t=await res.text();if(t.length<200000)netlog.push({url:u.slice(0,180),status:res.status(),body:t.slice(0,40000)});}catch{}}});
await page.setCookie(...state.cookies);
await page.goto(BASE+'/Nui/ViewModule.aspx',{waitUntil:'domcontentloaded'});
await page.evaluate((e)=>{for(const {name,value} of e)localStorage.setItem(name,value)},state.origins[0].localStorage);
await page.reload({waitUntil:'domcontentloaded'});
await page.waitForFunction(()=>document.body.innerText.length>200,{timeout:120000});
await new Promise(r=>setTimeout(r,5000));
await page.evaluate(()=>{location.hash='#SectionModuleV2/ChuPromoCohortStat7386c037Section'});
await new Promise(r=>setTimeout(r,18000));
netlog.length=0;
// click AnalyticsDataView button
const clk=await page.evaluate(()=>{
  const b=document.getElementById('view-button-AnalyticsDataView-wrapperEl');
  if(!b)return 'nobtn';
  b.dispatchEvent(new MouseEvent('click',{bubbles:true}));
  return 'clicked';
});
console.log('click:',clk);
await new Promise(r=>setTimeout(r,25000));
// scroll through page to trigger lazy widgets
await page.evaluate(async()=>{const el=document.scrollingElement||document.documentElement;for(let y=0;y<=el.scrollHeight;y+=600){el.scrollTop=y;await new Promise(r=>setTimeout(r,300));}el.scrollTop=0;});
await new Promise(r=>setTimeout(r,8000));
const vis=await page.evaluate(()=>{
  const t=document.body.innerText;
  return {hasR3:/R-3/.test(t),hasR4:/R-4/.test(t),hasMerge:/Объединённая|объединённ/i.test(t),
    cohort:/2026-1[012]|когорт/i.test(t),snippet:(t.match(/Объединённая[^\n]*/g)||[]).slice(0,4),
    tabs:Array.from(document.querySelectorAll('li.ts-box-sizing')).map(e=>(e.innerText||'').trim()).filter(Boolean).slice(0,15)};
});
console.log(JSON.stringify(vis,null,1).slice(0,2500));
await page.screenshot({path:OUT+'/fix9-closeout-13b-cohort-section-dashboard.png'});
fs.writeFileSync('/tmp/sectdash_net.json',JSON.stringify(netlog,null,1));
console.log('NET',netlog.length);
netlog.forEach(n=>console.log(' -',n.status,n.url.slice(0,150)));
await browser.close();
