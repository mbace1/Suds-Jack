const { chromium } = require('playwright');
const assert = require('node:assert/strict');
(async () => {
 const browser = await chromium.launch({headless:true, ...(process.env.BROWSER_PATH ? {executablePath:process.env.BROWSER_PATH} : {})});
 try {
  // v46: a fight opens with every rival on screen. A pip is somebody off the
  // edge, so on every fight and every screen there must be none.
  await Promise.all([[390,844],[844,390],[820,1180],[1280,800]].map(async ([width,height])=>{
   const page=await browser.newPage({viewport:{width,height},hasTouch:width<900,isMobile:width<900});
   await page.goto((process.env.TURF_BASE_URL || 'http://127.0.0.1:8767') +'/turf/?run=old');
   for (let i=0;i<7;i++) {
    if (i) await page.reload();
    await page.locator('#titleStart:not([disabled])').waitFor();
    await page.evaluate(n=>window.__turf.setSequenceIndex(n),i);
    await page.locator('#titleStart').click();
    await page.locator('#title').waitFor({state:'hidden'}); await page.waitForTimeout(250);
    assert.equal(await page.locator('#offscreen .pip').count(),0,`${width}x${height}, fight ${i+1}: somebody starts off screen`);
   }
   await page.close();
  }));
 for (const touch of [false,true]) {
   const page = await browser.newPage({viewport:touch?{width:390,height:844}:{width:1280,height:800},hasTouch:touch,isMobile:touch});
   const errors=[]; page.on('pageerror', e=>errors.push(e.message));
   await page.goto((process.env.TURF_BASE_URL || 'http://127.0.0.1:8767') +'/turf/?run=old');
   await page.locator('#titleStart:not([disabled])').waitFor();
   await page.locator('#titleStart')[touch?'tap':'click']();
   await page.locator('#title').waitFor({state:'hidden'});
   await page.locator('.unitBtn').first()[touch?'tap':'click']();
   assert.match(await page.locator('#fieldGuide').innerText(),/inside the blue line/);
   // Inspect available tiles to choose a real screen target; movement goes
   // through the canvas input, never the debug command.
   await page.waitForTimeout(450);
   const pt=await page.evaluate(()=>{
    const s=window.__turf.state();
    const c=[...document.querySelectorAll('.chip')].map(e=>e.getBoundingClientRect()).filter(r=>r.width);
    // The nearest tile no button is lying on.
    const u=s.units.find(q=>q.uid===s.selected);
    const spot=[...s.moveTiles.keys()].map(k=>k.split(',').map(Number)).filter(([x,y])=>!s.units.some(q=>q.hp>0&&q.x===x&&q.y===y))
     .sort((a,b)=>Math.abs(a[0]-u.x)+Math.abs(a[1]-u.y)-Math.abs(b[0]-u.x)-Math.abs(b[1]-u.y)).map(([x,y])=>window.__turf.at(x,y))
     .find(p=>p.x>0&&p.y>0&&p.x<innerWidth&&p.y<innerHeight&&!c.some(r=>p.x>r.left-4&&p.x<r.right+4&&p.y>r.top-4&&p.y<r.bottom+4));
    return {uid:u.uid,...spot};
   });
   if(touch) {
    // A finger has no hover: the first tap shows, and only the second one goes.
    await page.touchscreen.tap(pt.x,pt.y); await page.waitForTimeout(120);
    assert.equal(await page.evaluate(uid=>window.__turf.state().units.find(u=>u.uid===uid).actedMove,pt.uid),false,'the first tap moved somebody');
    assert.equal(await page.evaluate(()=>window.__turf.plan()?.type),'move');
    await page.locator('#confirmBtn').tap();
   } else await page.mouse.click(pt.x,pt.y);
   await page.waitForFunction(uid=>window.__turf.state().units.find(u=>u.uid===uid).actedMove,pt.uid);
   // Keyboard navigation also follows the production input path.
   // With nothing in hand Escape is the menu, and Escape again puts it away.
   await page.keyboard.press('Escape');
   assert.equal(await page.locator('#menu').isVisible(),true);
   await page.keyboard.press('Escape');
   assert.equal(await page.locator('#menu').isVisible(),false);
   await page.locator('.unitBtn').first()[touch?'tap':'click']();
   await page.locator('#endTurnBtn')[touch?'tap':'click']();
   await page.waitForFunction(()=>window.__turf.state().round>1 || window.__turf.state().result,{},{timeout:30000});
   assert.equal(errors.length,0,errors.join('\n'));
   await page.screenshot({path:`turf/test/field-guide-${touch?'touch':'desktop'}.png`});
   console.log('PASS',touch?'touch':'desktop','start, select, board movement, cancel, end turn, enemy resolution');
   await page.close();
  }
 } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exit(1)});
