import puppeteer from 'puppeteer';
import fs from 'fs';
import {boot,BASE,SECTION_HASH} from './filterkit.mjs';
const state=JSON.parse(fs.readFileSync('/tmp/bpmsoft-supervisor.state.json','utf8'));
const browser=await puppeteer.launch({headless:true,args:['--no-sandbox','--disable-blink-features=AutomationControlled','--window-size=1600,1000'],defaultViewport:{width:1600,height:1000}});
const page=await browser.newPage(); page.setDefaultTimeout(120000);
await boot(page,state);
await page.goto(BASE+'/Nui/ViewModule.aspx'+SECTION_HASH,{waitUntil:'domcontentloaded'});
await new Promise(r=>setTimeout(r,20000));
const info=await page.evaluate(()=>{
  const ES=BPMSoft.configuration&&BPMSoft.configuration.EntityStructure||{};
  const MS=BPMSoft.configuration&&BPMSoft.configuration.ModuleStructure||{};
  const keys=Object.keys(ES);
  const chuKeys=keys.filter(k=>/Chu/i.test(k));
  const sample={};
  chuKeys.slice(0,10).forEach(k=>{const e=ES[k];sample[k]={hasAttr:!!e.attribute,attr:e.attribute,pages:e.pages?e.pages.length:0,keys:Object.keys(e).slice(0,8)};});
  return {total:keys.length, chuKeys, sample,
    cohort: ES['ChuPromoCohortStat']?{keys:Object.keys(ES['ChuPromoCohortStat']),attr:ES['ChuPromoCohortStat'].attribute,pages:ES['ChuPromoCohortStat'].pages}:null,
    cohortMS: MS['ChuPromoCohortStat']||null,
    promoCode: ES['ChuPromoCode']?{attr:ES['ChuPromoCode'].attribute,pages:ES['ChuPromoCode'].pages&&ES['ChuPromoCode'].pages.length}:null};
});
console.log(JSON.stringify(info,null,1).slice(0,6000));
await browser.close();
