const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');

(async () => {
 const root = fs.existsSync(path.join(__dirname, '../_site/index.html'))
  ? path.join(__dirname, '../_site') : path.join(__dirname, '..');
 const server = process.env.ICEMAN_BASE_URL ? null : http.createServer((request, response) => {
  const requested = path.join(root, decodeURIComponent(request.url.split('?')[0]));
  const file = requested.startsWith(root) && fs.existsSync(requested) && fs.statSync(requested).isFile()
   ? requested : path.join(root, 'index.html');
  const types = {'.html':'text/html','.js':'application/javascript','.css':'text/css','.webp':'image/webp','.png':'image/png','.jpeg':'image/jpeg','.woff2':'font/woff2'};
  response.setHeader('Content-Type', types[path.extname(file)] || 'application/octet-stream');
  fs.createReadStream(file).pipe(response);
 });
 if (server) await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
 const base = process.env.ICEMAN_BASE_URL || `http://127.0.0.1:${server.address().port}`;
 try {
  for (const [width,height] of [[1440,900],[390,844],[390,680],[320,640],[768,1024]]) {
   const browser = await chromium.launch({headless:true,
    ...(process.env.ICEMAN_BROWSER_EXECUTABLE ? {executablePath:process.env.ICEMAN_BROWSER_EXECUTABLE,args:['--no-sandbox','--disable-dev-shm-usage','--no-zygote','--single-process']} : {})});
   try {
    const page = await browser.newPage({viewport:{width,height},isMobile:width<821,hasTouch:width<821});
    const errors=[];
    page.on('pageerror', error => errors.push(error.message));
    await page.addInitScript(() => localStorage.setItem('iceman-consent',JSON.stringify({essential:true,analytics:false})));
    await page.goto(base+'/nosotros/',{waitUntil:'networkidle'});
    await page.evaluate(async () => {
     const photos=[...document.querySelectorAll('.brand-story img')];
     photos.forEach(photo => photo.loading='eager');
     await Promise.all(photos.map(photo => photo.decode().catch(() => {})));
     await document.fonts.ready;
    });
    const tick=()=>page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
    await tick();
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,'no overflow '+width);
    for (const id of ['concepts','values']) {
     let geometry;
     for (const [progress,expected] of [[0,0],[.5,1],[1,2],[.5,1],[0,0]]) {
      await page.evaluate(({id,progress}) => {
       const section=document.querySelector(`[data-story-selector="${id}"]`);
       const header=parseFloat(section.style.getPropertyValue('--story-header'));
       const travel=section.offsetHeight-section.firstElementChild.offsetHeight;
       scrollTo({top:section.getBoundingClientRect().top+scrollY-header+travel*progress,behavior:'instant'});
      },{id,progress});
      await tick();
      const state=await page.locator(`[data-story-selector="${id}"]`).evaluate(section=>({
       selected:Number(section.querySelector('[aria-pressed="true"]').dataset.storyOption),
       pinnedTop:section.firstElementChild.getBoundingClientRect().top,
       header:parseFloat(section.style.getPropertyValue('--story-header')),
       geometry:[section.offsetHeight,section.firstElementChild.offsetHeight,section.querySelector('.story-panel-image').offsetHeight],
       loaded:[...section.querySelectorAll('.story-panel-slide img')].every(img=>img.complete&&img.naturalWidth>0)
      }));
      assert.equal(state.loaded,true,id+' photos load');
      assert.ok(Math.abs(state.pinnedTop-state.header)<2,id+' stays pinned '+width+' '+progress);
      assert.equal(state.selected,expected,id+' forward/reverse '+width+' '+progress);
      if(geometry) assert.deepEqual(state.geometry.slice(0,width<821?3:2),geometry.slice(0,width<821?3:2),id+' selection cannot move the layout '+width);
      geometry=state.geometry;
     }
    }
    if(width<821) {
     const client=await page.context().newCDPSession(page);
     await page.evaluate(()=>{
      window.storyTouchCanceled=0;
      window.storyScrollCalls=0;
      addEventListener('touchmove',event=>queueMicrotask(()=>{if(event.defaultPrevented)window.storyTouchCanceled++;}));
      const nativeScrollTo=window.scrollTo.bind(window);
      window.scrollTo=(...args)=>{window.storyScrollCalls++;return nativeScrollTo(...args);};
     });
     const swipe=async(direction,distance=170)=>{
      const x=width*.55, y=direction>0?height*.72:height*.28;
      await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
      for(let step=1;step<=10;step++){
       await client.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y-direction*distance*step/10}]});
       await page.waitForTimeout(24);
      }
      await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      await page.waitForTimeout(560);
      await tick();
     };
     for (const id of ['concepts','values']) {
      await page.evaluate(id=>{
       const s=document.querySelector(`[data-story-selector="${id}"]`);
       scrollTo({top:s.getBoundingClientRect().top+scrollY-parseFloat(s.style.getPropertyValue('--story-header')),behavior:'instant'});
      },id);
      await tick();
      for(const [direction,expected] of [[1,1],[1,2],[-1,1],[-1,0]]) {
       await swipe(direction,220);
       const state=await page.locator(`[data-story-selector="${id}"]`).evaluate(s=>({
        active:Number(s.querySelector('[aria-pressed="true"]').dataset.storyOption),
        pinned:s.firstElementChild.getBoundingClientRect().top,
        header:parseFloat(s.style.getPropertyValue('--story-header'))
       }));
       assert.equal(state.active,expected,`one swipe = one word ${id} ${width} ${direction}`);
       assert.ok(Math.abs(state.pinned-state.header)<2,`screen stays pinned ${id} ${width}`);
      }
     }
     // Outgoing boundary gestures stay native; reversing enters on the last word.
     await page.evaluate(()=>{
      const s=document.querySelector('[data-story-selector="values"]');
      scrollTo({top:s.getBoundingClientRect().top+scrollY-parseFloat(s.style.getPropertyValue('--story-header'))+s.offsetHeight-s.firstElementChild.offsetHeight,behavior:'instant'});
     });
     await tick();
     const start=await page.evaluate(()=>scrollY);
     await swipe(1);
     const after=await page.evaluate(()=>scrollY);
     assert.ok(after>start+50,'touch exits last frame '+width);
     await swipe(-1);
     assert.ok(await page.evaluate(()=>scrollY)<after-50,'reverse reenters last word '+width);
     for(let i=0;i<5;i++) await swipe(1,220);
     assert.ok(await page.locator('.site-footer').evaluate(el=>el.getBoundingClientRect().top)<height,'footer is reachable '+width);
     assert.ok(await page.evaluate(()=>window.storyTouchCanceled)>0,'stepped swipes stop native momentum '+width);
     // Browser toolbar-sized viewport changes must not unpin the whole scene.
     const before=await page.locator('[data-story-selector="values"]').getAttribute('class');
     await page.setViewportSize({width,height:height-70});
     await tick();
     assert.equal(await page.locator('[data-story-selector="values"]').getAttribute('class'),before,'toolbar resize keeps scroll mode '+width);
     await page.emulateMedia({reducedMotion:'reduce'});
     await tick();
     await page.locator('[data-story-selector="values"] [data-story-option="2"]').click();
     assert.equal(await page.locator('[data-story-selector="values"] [data-story-option="2"]').getAttribute('aria-pressed'),'true');
     assert.equal(await page.locator('[data-story-selector="values"]>.wrap').evaluate(el=>getComputedStyle(el).position),'relative');
    }
    if(width>820) {
     for(const id of ['concepts','values']) {
      await page.evaluate(id=>{
       const s=document.querySelector(`[data-story-selector="${id}"]`);
       scrollTo({top:s.getBoundingClientRect().top+scrollY-parseFloat(s.style.getPropertyValue('--story-header')),behavior:'instant'});
      },id);
      await tick();
      await page.mouse.move(width*.7,height*.6);
      for (let i=0;i<4;i++) await page.mouse.wheel(0,1200);
      await page.waitForTimeout(650);
      assert.equal(await page.locator(`[data-story-selector="${id}"] [aria-pressed="true"]`).getAttribute('data-story-option'),'1','trackpad burst stops on the next word '+id);
      await page.mouse.wheel(0,1200);
      await page.waitForTimeout(650);
      assert.equal(await page.locator(`[data-story-selector="${id}"] [aria-pressed="true"]`).getAttribute('data-story-option'),'2','fresh wheel advances '+id);
      await page.mouse.wheel(0,-1200);
      await page.waitForTimeout(650);
      assert.equal(await page.locator(`[data-story-selector="${id}"] [aria-pressed="true"]`).getAttribute('data-story-option'),'1','wheel reverses '+id);
     }
    }
    assert.deepEqual(errors,[],'no JS errors '+width);
    console.log('ICEMAN_VALIDATED '+width+'x'+height+' one gesture per word, reverse, stable photos, boundary release and reduced motion');
   } finally { await browser.close(); }
  }
 } finally { server?.close(); }
})().catch(error=>{console.error(error);process.exit(1);});
