// Open #DashboardsModule/<id>, wait, verify widget captions, screenshot.
// usage: node dashopen.mjs <state> <dashId> <shotPrefix> [waitSec]
import puppeteer from 'puppeteer';
import fs from 'fs';
const [, , stateFile, dashId, shotPrefix, waitSec='30'] = process.argv;
const BASE='https://study-mirea389.cloudbpm.ru';
const state=JSON.parse(fs.readFileSync(stateFile,'utf8'));
const browser=await puppeteer.launch({headless:true,args:['--no-sandbox','--disable-blink-features=AutomationControlled'],defaultViewport:{width:1600,height:1000}});
const page=await browser.newPage(); page.setDefaultTimeout(150000);
const netlog=[];
page.on('response',async res=>{const u=res.url();const ct=res.headers()['content-type']||'';if(/json|text/i.test(ct)&&!/\.(js|css|png|svg|woff)/i.test(u)){try{const t=await res.text();if(t.length<200000)netlog.push({url:u.slice(0,160),body:t.slice(0,40000)});}catch{}}});
await page.setCookie(...state.cookies);
await page.goto(BASE+'/Nui/ViewModule.aspx',{waitUntil:'domcontentloaded'});
await page.evaluate((e)=>{for(const {name,value} of e) localStorage.setItem(name,value)},state.origins[0].localStorage);
await page.reload({waitUntil:'domcontentloaded'});
await page.waitForFunction(()=>document.body.innerText.length>200,{timeout:150000});
await new Promise(r=>setTimeout(r,4000));
await page.evaluate((h)=>{location.hash=`#DashboardsModule/${h}`},dashId);
await new Promise(r=>setTimeout(r,12000));
await page.evaluate(async()=>{const el=document.scrollingElement||document.documentElement;for(let y=0;y<=el.scrollHeight;y+=600){el.scrollTop=y;await new Promise(r=>setTimeout(r,200));}el.scrollTop=0;});
await new Promise(r=>setTimeout(r,parseInt(waitSec)*1000));
const txt=await page.evaluate(()=>(document.body.innerText||'').replace(/\s+/g,' '));
console.log('LEN:',txt.length);
console.log('TEXT:',txt.slice(0,2500));
await page.screenshot({path:shotPrefix+'.png'});
await page.screenshot({path:shotPrefix+'-full.png',fullPage:true});
fs.writeFileSync(shotPrefix+'-net.json',JSON.stringify(netlog,null,1));
console.log('NET:',netlog.length);
await browser.close();
