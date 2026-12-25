import puppeteer from 'puppeteer';
import fs from 'fs';
const [, , stateFile, panelText, shotPrefix] = process.argv;
const BASE = 'https://study-mirea389.cloudbpm.ru';
const state = JSON.parse(fs.readFileSync(stateFile, 'utf8'));
const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox','--disable-blink-features=AutomationControlled','--window-size=1600,1000'], defaultViewport:{width:1600,height:1000}});
const page = await browser.newPage();
page.setDefaultTimeout(120000);
await page.setCookie(...state.cookies);
await page.goto(BASE + '/Nui/ViewModule.aspx', { waitUntil: 'domcontentloaded' });
await page.evaluate((entries) => { for (const {name,value} of entries) localStorage.setItem(name,value); }, state.origins[0].localStorage);
await page.reload({ waitUntil: 'domcontentloaded' });
await page.waitForFunction((t) => document.body.innerText.includes(t), {timeout:120000}, 'ProfIT');
await new Promise(r=>setTimeout(r,5000));
// find panel and click its header/link
const info = await page.evaluate((txt) => {
  const panels=[...document.querySelectorAll('.p-panelmenu-panel')];
  const p=panels.find(e=>(e.innerText||'').trim().startsWith(txt));
  if(!p) return {found:false};
  const header=p.querySelector('.p-panelmenu-header, a, [class*=header], [role=button]') || p.firstElementChild;
  const r=header.getBoundingClientRect();
  header.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true}));
  return {found:true, headerCls:(header.className||'').toString().slice(0,80), x:r.x+r.width/2, y:r.y+r.height/2, html:header.outerHTML.slice(0,300)};
}, panelText);
console.log('panel:',JSON.stringify(info));
await new Promise(r=>setTimeout(r,4000));
const items = await page.evaluate(() => {
  const out=[];
  document.querySelectorAll('.p-menuitem, .p-menuitem-link, a, li, span').forEach(el=>{
    const t=(el.innerText||'').trim().replace(/\s+/g,' ');
    if(t && t.length<80 && el.offsetWidth>0 && el.children.length<=3) out.push({tag:el.tagName,cls:(el.className||'').toString().slice(0,70),text:t.slice(0,70)});
  });
  return out;
});
fs.writeFileSync(shotPrefix+'-items.json', JSON.stringify(items,null,1));
for(const it of items.filter(x=>/Верси|Тест|виз|Виз|Онлайн|Промо|Турнир|Каталог|Отчет|Доступ/i.test(x.text))) console.log(JSON.stringify(it));
await page.screenshot({path:shotPrefix+'.png'});
await browser.close();
