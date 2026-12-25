// Shared helpers for cohort section filter automation
export const BASE='https://study-mirea389.cloudbpm.ru';
export const SECTION_HASH='#SectionModuleV2/ChuPromoCohortStat7386c037Section';

export async function boot(page,state){
  await page.setCookie(...state.cookies);
  await page.goto(BASE+'/Nui/ViewModule.aspx',{waitUntil:'domcontentloaded'});
  await page.evaluate((e)=>{for(const {name,value} of e)localStorage.setItem(name,value)},state.origins[0].localStorage);
  await page.reload({waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>document.body.innerText.length>200,{timeout:120000});
  await new Promise(r=>setTimeout(r,5000));
  await page.evaluate(h=>{location.hash=h},SECTION_HASH);
  await new Promise(r=>setTimeout(r,16000));
}

// returns true when Ext filteredit container + FilterEdit child are ready
export async function ensureFilterEdit(page){
  for(let i=0;i<25;i++){
    // if AnalyticsDataView is active, switch to GridDataView first
    await page.evaluate(()=>{const b=document.getElementById('view-button-GridDataView-wrapperEl');if(b)b.dispatchEvent(new MouseEvent('click',{bubbles:true}));});
    await new Promise(r=>setTimeout(r,1200));
    const ok=await page.evaluate(()=>{
      try{
        const c=Ext.getCmp('filteredit');
        if(!c||!c.items)return false;
        const items=(c.items.items||c.items.getRange&&c.items.getRange()||[]);
        return items.some(x=>/FilterEdit/.test(x.xtype||x.$className||''));
      }catch(e){return false;}
    });
    if(ok)return true;
    // try opening panel via funnel container / filterButton marker
    const pos=await page.evaluate(()=>{
      let b=document.querySelector('[data-item-marker="filterButton"]');
      if(!b||!b.offsetWidth){const fc=document.querySelector('.filters-container-wrapClass');if(fc){const btns=Array.from(fc.querySelectorAll('[class*=btn],span,div')).filter(e=>{const r=e.getBoundingClientRect();return r.width>10&&r.height>10;});b=btns[btns.length-1]||fc;}}
      if(!b||!b.offsetWidth)return null;const r=b.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};
    });
    if(pos){await page.mouse.click(pos.x,pos.y);await new Promise(r=>setTimeout(r,2500));}
    await new Promise(r=>setTimeout(r,1500));
  }
  return false;
}

// add a rule via UI column-picker modal; returns true if rule row appeared
export async function addRuleViaUI(page,columnCaption){
  const c=await page.evaluate(()=>{const el=document.querySelector('.filteredit-group-rules-add');if(!el)return null;el.scrollIntoView({block:'center'});const r=el.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};});
  if(!c)return false;
  await page.mouse.click(c.x,c.y);
  await new Promise(r=>setTimeout(r,3000));
  const cb=await page.evaluate(()=>{const el=document.getElementById('itemComboBox-el');if(!el)return null;const r=el.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};});
  if(!cb)return false;
  await page.mouse.click(cb.x,cb.y);
  await new Promise(r=>setTimeout(r,2000));
  await page.keyboard.type(columnCaption,{delay:40});
  await new Promise(r=>setTimeout(r,2500));
  const target=await page.evaluate((cap)=>{
    const items=Array.from(document.querySelectorAll('.listview li'));
    const it=items.find(e=>(e.innerText||'').trim()===cap&&e.getBoundingClientRect().width>0);
    if(!it)return null;const r=it.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};
  },columnCaption);
  if(!target)return false;
  await page.mouse.click(target.x,target.y);
  await new Promise(r=>setTimeout(r,1500));
  const sel=await page.evaluate(()=>{const el=document.querySelector('[data-item-marker="select-button"]');if(!el)return null;const r=el.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};});
  if(!sel)return false;
  await page.mouse.click(sel.x,sel.y);
  await new Promise(r=>setTimeout(r,2500));
  await new Promise(r=>setTimeout(r,2500));
  // verify a rule row exists in DOM
  return await page.evaluate(()=>!!document.querySelector('.filteredit-rule'));
}

// get filterManager + nodes helper (runs in page)
export const FM_HELPER=`(function(){
  const c=Ext.getCmp('filteredit');
  if(!c||!c.items)return {err:'no cmp'};
  const items=(c.items.items||c.items.getRange&&c.items.getRange()||[]);
  const fe=items.find(i=>/FilterEdit/.test(i.xtype||i.$className||''));
  if(!fe)return {err:'no fe'};
  return {fm:fe.filterManager,fe:model=>model,feObj:fe};
})()`;

// apply current filteredit state
export async function applyFilter(page){
  return await page.evaluate(()=>{
    const c=Ext.getCmp('filteredit');
    const items=(c.items.items||c.items.getRange&&c.items.getRange()||[]);
    const fe=items.find(i=>/FilterEdit/.test(i.xtype||i.$className||''));
    if(fe&&fe.model&&typeof fe.model.applyButton==='function'){fe.model.applyButton();return 'applied';}
    return 'noapply';
  });
}
