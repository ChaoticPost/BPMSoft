import puppeteer from 'puppeteer';
import fs from 'fs';
const [, , stateFile, shotPrefix] = process.argv;
const BASE = 'https://study-mirea389.cloudbpm.ru';
const state = JSON.parse(fs.readFileSync(stateFile, 'utf8'));
const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox','--disable-blink-features=AutomationControlled','--window-size=1600,1000'], defaultViewport:{width:1600,height:1000}});
const page = await browser.newPage();
page.setDefaultTimeout(120000);
await page.setCookie(...state.cookies);
await page.goto(BASE + '/Nui/ViewModule.aspx', { waitUntil: 'domcontentloaded' });
await page.evaluate((entries) => { for (const {name,value} of entries) localStorage.setItem(name,value); }, state.origins[0].localStorage);
await page.reload({ waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => document.body.innerText.includes('ProfIT'), { timeout: 120000 });
await new Promise(r=>setTimeout(r,5000));
// dump panelmenu tree
const tree = await page.evaluate(() => {
  const out=[];
  document.querySelectorAll('.p-panelmenu-panel, .p-panelmenu-content, .p-menuitem, a, [class*=menuitem]').forEach(el=>{
    const t=(el.innerText||'').trim().replace(/\s+/g,' ');
    if(t && t.length<80 && el.offsetWidth>0) out.push({tag:el.tagName,cls:(el.className||'').toString().slice(0,70),text:t.slice(0,70)});
  });
  return out.slice(0,300);
});
fs.writeFileSync(shotPrefix+'-menu.json', JSON.stringify(tree,null,1));
console.log('items',tree.length);
for(const it of tree.filter(x=>/ProfIT|Верси|Тест|виз|Виз/i.test(x.text))) console.log(JSON.stringify(it));
await browser.close();
