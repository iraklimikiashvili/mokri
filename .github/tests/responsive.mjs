import { chromium, firefox, webkit } from 'playwright';
import { createServer } from 'node:https';
import { readFile, readdir, stat } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
const certDir=await mkdtemp(resolve(tmpdir(),'mokri-qa-'));
execFileSync('openssl',['req','-x509','-newkey','rsa:2048','-nodes','-keyout',resolve(certDir,'key.pem'),'-out',resolve(certDir,'cert.pem'),'-days','1','-subj','/CN=127.0.0.1','-addext','subjectAltName=IP:127.0.0.1'],{stdio:'ignore'});

const main=resolve(process.cwd()), shop=resolve(process.env.SHOP_ROOT || '../shop-mokri');
const paths=(await readdir(main)).filter(n=>n.endsWith('.html')).map(n=>'/'+n);
paths.push('/blog-site/index.html');
try { paths.push(...(await readdir(shop)).filter(n=>n.endsWith('.html')).map(n=>'/__shop/'+n)); }
catch(e) { if(process.env.REQUIRE_SHOP==='1') throw e; }
const types={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'application/javascript; charset=utf-8','.svg':'image/svg+xml','.xml':'application/xml','.txt':'text/plain'};
const server=createServer({key:await readFile(resolve(certDir,'key.pem')),cert:await readFile(resolve(certDir,'cert.pem'))},async (req,res)=>{
  try {
    const path=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
    if(req.method!=='GET'&&req.method!=='HEAD'){res.writeHead(405).end();return;}
    const isShop=path.startsWith('/__shop/');
    const root=isShop?shop:main;
    let file=resolve(root,'.'+(isShop?path.slice(7):path));
    if(file!==root&&!file.startsWith(root+sep)){res.writeHead(403).end();return;}
    if((await stat(file)).isDirectory())file=resolve(file,'index.html');
    const bytes=await readFile(file);
    res.writeHead(200,{'Content-Type':types[extname(file)]||'application/octet-stream'});
    res.end(req.method==='HEAD'?undefined:bytes);
  } catch { res.writeHead(404).end(); }
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base='https://127.0.0.1:'+server.address().port;
const sizes=[[280,653],[320,568],[360,800],[375,667],[390,844],[430,932],[568,320],[768,1024],[820,1180],[1024,768],[1199,800],[1200,800],[1280,720],[1366,768],[1440,900],[1499,900],[1500,900],[1536,864],[1920,1080],[2560,1440],[3840,2160]];
const engines={chromium,firefox,webkit};
const browserName=process.env.BROWSER||'chromium';
const browser=await engines[browserName].launch({headless:true});
const context=await browser.newContext({viewport:{width:1280,height:800},reducedMotion:'reduce',ignoreHTTPSErrors:true});
await context.addInitScript(()=>{try{sessionStorage.setItem('mokri-splash-seen','1');if(location.pathname.startsWith('/__shop/'))localStorage.setItem('mokri-shop-cart',JSON.stringify({'yubikey-5-nfc':1}));}catch{}});
await context.route('**/*',route=>{
  const req=route.request(), url=new URL(req.url());
  if(req.method()==='GET'&&(url.origin===base||['fonts.googleapis.com','fonts.gstatic.com'].includes(url.hostname)))return route.continue();
  return route.abort();
});
const errors=[];let count=0;
try{
 for(const path of paths){
  const page=await context.newPage();
  try {
  page.on('pageerror',e=>errors.push(path+' script error: '+e.message));
  page.on('requestfailed',req=>{if(req.url().startsWith(base)&&/\.(css|js)(\?|$)/.test(req.url()))errors.push(path+' failed asset: '+req.url()+' '+req.failure()?.errorText);});
  const response=await page.goto(base+path,{waitUntil:'domcontentloaded'});
  assert.equal(response.status(),200,path);
  await page.evaluate(()=>document.fonts.ready);
  if(path==='/index.html')await page.locator('#splash').waitFor({state:'hidden',timeout:12000});
  for(const lang of ['ka','en','ru']){
   await page.setViewportSize({width:1920,height:1080});
   const langBtn=page.locator('[data-lang-set="'+lang+'"],[data-language="'+lang+'"]').first();
   if(await langBtn.count()){await langBtn.click();await page.waitForFunction(l=>document.documentElement.lang===l,lang,{timeout:5000});assert.equal(await page.locator('html').getAttribute('lang'),lang,path+' language');}
   for(const [width,height] of sizes){
    await page.setViewportSize({width,height});
    await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    const issues=await page.evaluate(()=>{
      const result=[], max=document.documentElement.clientWidth;
      const visible=e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return r.width>0&&r.height>0&&s.display!=='none'&&s.visibility!=='hidden'&&Number(s.opacity)>0;};
      const box=e=>e.getBoundingClientRect();
      const header=document.querySelector('.lang-bar,.topbar');
      if(header){
        const controls=[...header.querySelectorAll('.lang-bar-logo,.wordmark,.lang-switcher,.languages,.nav-toggle,.nav-cart,.header-nav-link')].filter(e=>{
          if(!visible(e))return false;
          const r=box(e),nav=e.closest('.header-nav');
          return !(nav&&!header.classList.contains('is-open')&&getComputedStyle(nav).position==='fixed')&&r.bottom>0;
        });
        for(const e of controls){const r=box(e);if(r.left< -2||r.right>max+2)result.push('header overflow '+e.textContent.trim().slice(0,35));}
        for(let i=0;i<controls.length;i++)for(let j=i+1;j<controls.length;j++){
          const a=controls[i],b=controls[j];if(a.contains(b)||b.contains(a))continue;
          const x=box(a),y=box(b),w=Math.min(x.right,y.right)-Math.max(x.left,y.left),h=Math.min(x.bottom,y.bottom)-Math.max(x.top,y.top);
          if(w>2&&h>2)result.push('header overlap '+a.textContent.trim().slice(0,20)+' / '+b.textContent.trim().slice(0,20));
        }
      }
      if(document.documentElement.scrollWidth>max+2)result.push('document horizontal overflow '+document.documentElement.scrollWidth+'/'+max);
      for(const e of document.querySelectorAll('.audience-card,.svc-card,.contact-card,.price-section,.checkout-content,.guide-card,.panel,.product-detail,.cart-panel,.summary-panel,.checkout-layout,.footer-social')){
        if(!visible(e))continue;const r=box(e);
        if(r.left< -2||r.right>max+2)result.push('content overflow '+e.className);
        if(e.scrollWidth>e.clientWidth+4)result.push('container clipped '+e.className);
      }
      return [...new Set(result)];
    });
    if(issues.length)errors.push(path+' '+lang+' '+width+'x'+height+': '+issues.join('; '));
    count++;
   }
  }
  await page.setViewportSize({width:360,height:800});
  const toggle=page.locator('#navToggle');
  if(await toggle.count()&&await toggle.isVisible()){
    await toggle.click();
    if(await toggle.getAttribute('aria-expanded')!=='true')errors.push(path+' mobile menu did not open');
    await page.keyboard.press('Escape');
    if(await toggle.getAttribute('aria-expanded')!=='false')errors.push(path+' mobile menu did not close');
  }
  if(path==='/remote-access.html'){
    await page.locator('#tab-mac').click();
    if(!(await page.locator('#panel-mac').isVisible())||await page.locator('#panel-win').isVisible())errors.push(path+' macOS tabs');
    await page.locator('#tab-win').click();
    if(!(await page.locator('#panel-win').isVisible())||await page.locator('#panel-mac').isVisible())errors.push(path+' Windows tabs');
  }
  if(path==='/pricing.html'){
    const search=page.locator('.price-tools input').first();
    if(await search.count()){
      await search.fill('MOKRI_TEST_NO_MATCH_ABC123');
      if(await page.locator('.price-row:visible').count())errors.push(path+' search returned unexpected matches');
      await search.fill('');
    }
  }
  } catch(e){errors.push(path+': '+e.message);}
  finally{await page.close();}
 }
 console.log(browserName+': '+count+' page/language/viewport checks across '+paths.length+' HTML pages.');
 if(errors.length){console.error(errors.join('\n'));process.exitCode=1;}
 else console.log('All measured layout and basic navigation assertions passed.');
}finally{await browser.close();await new Promise(r=>server.close(r));await rm(certDir,{recursive:true,force:true});}
