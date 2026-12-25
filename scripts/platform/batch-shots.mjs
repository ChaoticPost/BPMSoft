import puppeteer from 'puppeteer';
import fs from 'fs';
// args: stateFile outDir hash1:shot1 hash2:shot2 ...
const [, , stateFile, outDir, ...pairs] = process.argv;
const BASE = 'https://study-mirea389.cloudbpm.ru';
const state = JSON.parse(fs.readFileSync(stateFile, 'utf8'));
const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox','--disable-blink-features=AutomationControlled','--window-size=1600,1000'], defaultViewport:{width:1600,height:1000}});
const page = await browser.newPage();
page.setDefaultTimeout(120000);
await page.setCookie(...state.cookies);
await page.goto(BASE + '/Nui/ViewModule.aspx', { waitUntil: 'domcontentloaded' });
await page.evaluate((entries) => { for (const {name,value} of entries) localStorage.setItem(name,value); }, state.origins[0].localStorage);
await page.reload({ waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => document.body.innerText.length>100, { timeout: 120000 });
await new Promise(r=>setTimeout(r,5000));
for(const pair of pairs){
  const [shot,hash]=pair.split(':');
  await page.evaluate((h)=>{location.hash=h;}, hash);
  await new Promise(r=>setTimeout(r,20000));
  await page.screenshot({path:`${outDir}/${shot}.png`});
  const dump=await page.evaluate(()=>{
    const fields=[...document.querySelectorAll('input,textarea')].filter(e=>e.offsetWidth>0).map(e=>({id:(e.id||'').replace(/^.*PageV2?/,'').slice(0,60),v:(e.value||'').slice(0,90)}));
    return {url:location.href,text:(document.body.innerText||'').replace(/\s+/g,' ').slice(0,4500),fields};
  });
  fs.writeFileSync(`${outDir}/${shot}.json`,JSON.stringify(dump,null,1));
  console.log('=== '+shot+' ===');
  console.log('FIELDS:',JSON.stringify(dump.fields));
  console.log('TEXT:',dump.text.slice(0,1200));
}
await browser.close();
