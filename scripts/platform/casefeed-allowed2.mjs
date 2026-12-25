import puppeteer from 'puppeteer';
import fs from 'fs';
const [, , stateFile, hash, shotPrefix] = process.argv;
const BASE = 'https://study-mirea389.cloudbpm.ru';
const state = JSON.parse(fs.readFileSync(stateFile, 'utf8'));
const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox','--disable-blink-features=AutomationControlled','--window-size=1600,1000'], defaultViewport:{width:1600,height:1000}});
const page = await browser.newPage();
page.setDefaultTimeout(120000);
const cap=[];
page.on('response', async r => {
  const u=r.url();
  if(/DcmService|DcmSchemaInfoRequest$|GetAllowedStages/i.test(u) && r.request().method()==='POST'){
    try{ const j=await r.json(); cap.push({url:u.slice(-80),req:(r.request().postData()||'').slice(0,500),res:JSON.stringify(j).slice(0,4000)}); }catch(e){ cap.push({url:u,res:'non-json'}); }
  }
});
await page.setCookie(...state.cookies);
await page.goto(BASE + '/Nui/ViewModule.aspx', { waitUntil: 'domcontentloaded' });
await page.evaluate((entries) => { for (const {name,value} of entries) localStorage.setItem(name,value); }, state.origins[0].localStorage);
await page.reload({ waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => document.body.innerText.length>100, { timeout: 120000 });
await new Promise(r=>setTimeout(r,5000));
await page.evaluate((h)=>{location.hash=h;}, hash);
await new Promise(r=>setTimeout(r,25000));
fs.writeFileSync(shotPrefix+'.json',JSON.stringify(cap,null,1));
for(const c of cap) console.log('URL:',c.url,'\nREQ:',c.req,'\nRES:',(c.res||'').slice(0,2500),'\n---');
await browser.close();
