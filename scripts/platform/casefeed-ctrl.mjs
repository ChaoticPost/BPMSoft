import puppeteer from 'puppeteer';
import fs from 'fs';
const [, , stateFile, hash, shotPrefix] = process.argv;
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
await page.evaluate((h)=>{location.hash=h;}, hash);
await new Promise(r=>setTimeout(r,25000));
const res = await page.evaluate(() => {
  const out={};
  // find ExtJS/Angular component owning stage items
  const el=document.querySelector('.stage-item');
  if(!el) return {err:'no stage-item'};
  // walk up to find component markers
  let n=el, chain=[];
  for(let i=0;i<12&&n;i++){ chain.push({tag:n.tagName,id:n.id||'',cls:(n.className||'').toString().slice(0,80)}); n=n.parentElement; }
  out.chain=chain;
  // check globals
  out.hasExt=typeof Ext!=='undefined';
  out.hasBPM=typeof BPMSoft!=='undefined';
  out.hasTerrasoft=typeof Terrasoft!=='undefined';
  // look for angular component with stage data
  const ng=el.closest('[ng-version],[class*=stage]');
  out.ngRoot=ng?(ng.getAttribute('ng-version')||ng.className):null;
  return out;
});
console.log(JSON.stringify(res,null,1));
await browser.close();
