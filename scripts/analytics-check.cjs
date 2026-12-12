const {chromium}=require('playwright');
const AxeBuilder=require('@axe-core/playwright').default;
const fs=require('fs'),path=require('path'),assert=require('assert/strict');
const root=path.join(__dirname,'..');
(async()=>{
 const browser=await chromium.launch();
 for(const scenario of ['preview','fresh','accepted','declined','privacy','automated','storage-blocked']){
  const context=await browser.newContext({viewport:{width:390,height:850}});
  await context.addInitScript(s=>{
   Object.defineProperty(navigator,'webdriver',{get:()=>s==='automated'});
   if(s==='privacy')Object.defineProperty(navigator,'globalPrivacyControl',{get:()=>true});
   if(!sessionStorage.getItem('test-seeded')&&['accepted','declined','privacy','automated'].includes(s))localStorage.setItem('gshm-analytics-consent-v2',s==='declined'?'declined':'accepted');
   sessionStorage.setItem('test-seeded','1');
   if(s==='storage-blocked')Storage.prototype.setItem=function(){throw Error('Storage disabled');};
  },scenario);
  const requests=[],errors=[];
  await context.route('**/*',async route=>{
   const u=new URL(route.request().url());
   if(/google-analytics\.com$|analytics\.google\.com$/.test(u.hostname)){
    requests.push({event:u.searchParams.get('en'),id:u.searchParams.get('tid'),location:u.searchParams.get('dl'),consent:u.searchParams.get('gcs')});
    return route.fulfill({status:204}); // No synthetic visits enter the real property.
   }
   if(['gshm.org','www.gshm.org','preview.invalid'].includes(u.hostname)){
    const file=path.join(root,u.pathname==='/'?'index.html':u.pathname);
    const type={'.html':'text/html','.js':'application/javascript','.css':'text/css','.svg':'image/svg+xml','.webp':'image/webp','.jpg':'image/jpeg','.avif':'image/avif'}[path.extname(file)];
    return route.fulfill({path:file,contentType:type});
   }
   if(u.hostname.endsWith('.clarity.ms'))return route.fulfill({status:204});
   return route.continue();
  });
  const page=await context.newPage(); page.on('pageerror',e=>errors.push(e.message));
  await page.goto((scenario==='preview'?'https://preview.invalid':'https://gshm.org')+'/?email=must-not-track@example.com');
  const panel=page.locator('#analytics-privacy');
  if(['fresh','storage-blocked'].includes(scenario)){
   assert.equal(await page.locator('script[src*="googletagmanager"]').count(),0,'no tag before consent');
   await page.getByRole('button',{name:'Allow analytics',exact:true}).click();
  }
  if(['fresh','accepted','storage-blocked'].includes(scenario)){
   await page.waitForFunction(()=>document.cookie.includes('_ga=') || window.dataLayer?.some(x=>x.event==='gtm.load'),{timeout:15000});
   await page.waitForTimeout(2500);
   assert(requests.some(r=>r.event==='page_view'&&r.id==='G-6W8BS0Z6Q8'&&r.consent==='G101'),'granted page view');
   assert(requests.every(r=>!r.location?.includes('?')),'query omitted');
   await panel.evaluate(el=>el.open=true);
   const axe=await new AxeBuilder({page}).include('.analytics-consent').analyze();
   assert.deepEqual(axe.violations.map(x=>x.id),[],'accessible consent');
   const before=requests.length;
   await page.getByRole('button',{name:'Decline analytics',exact:true}).click();
   await page.waitForTimeout(1000);
   assert.equal(requests.length,before,'revocation sends no further events');
   assert.equal(await page.evaluate(()=>document.cookie.includes('_ga=')),false,'cookies cleared');
   if(scenario==='storage-blocked'){
    await page.getByRole('button',{name:'Allow analytics',exact:true}).click();
    assert.equal(await page.evaluate(()=>window['ga-disable-G-6W8BS0Z6Q8']),false,'reallow works without storage');
   }
  }else{
   await page.waitForTimeout(300);
   assert.equal(await page.locator('script[src*="googletagmanager"]').count(),0,'excluded tag');
   assert.equal(requests.length,0,'excluded traffic');
  }
  assert.deepEqual(errors,[]);
  console.log(scenario+': passed');await context.close();
 }
 await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
