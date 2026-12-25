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
  const c=BPMSoft.configuration;
  const out={};
  out.structuresType=typeof c.Structures;
  if(c.Structures){out.structuresKeys=Object.keys(c.Structures).length;out.structuresChu=Object.keys(c.Structures).filter(k=>/ChuPromoCohort/i.test(k));out.structuresSample=c.Structures[Object.keys(c.Structures)[0]];}
  const es=c.EntityStructure||{};
  out.esPromoCode=es['ChuPromoCode'];
  out.esContactKeys=es['Contact']?Object.keys(es['Contact']):null;
  out.esContact=es['Contact'];
  // check a no-card entity if any
  return out;
});
console.log(JSON.stringify(info,null,1).slice(0,7000));
await browser.close();
