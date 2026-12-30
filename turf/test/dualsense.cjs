// A DUALSENSE PLAYS A FIGHT (v49). A stubbed pad, real presses, and the rule
// that matters most: nothing happens on the press that only shows you.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{const b=await chromium.launch({headless:true,...(process.env.BROWSER_PATH?{executablePath:process.env.BROWSER_PATH}:{})});try{
 const p=await b.newPage({viewport:{width:1194,height:834}}),errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.addInitScript(()=>{window.P={connected:true,mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:18},()=>({pressed:false,value:0}))};Object.defineProperty(navigator,'getGamepads',{value:()=>[P]});});
 const set=(i,v)=>p.evaluate(([i,v])=>{P.buttons[i]={pressed:v>0.5,value:v};},[i,v]);
 const press=async i=>{await set(i,1);await p.waitForTimeout(90);await set(i,0);await p.waitForTimeout(160);};
 const get=fn=>p.evaluate(fn);
 await p.goto((process.env.TURF_BASE_URL||'http://127.0.0.1:8767')+'/turf/?run=old');await p.locator('#titleStart:not([disabled])').waitFor();await p.waitForTimeout(200);
 await press(0);await p.waitForFunction(()=>__turf.state());await p.waitForTimeout(400);
 assert.equal(await get(()=>__turf.state().log.length),0,'the press that started the run was not the first order of it');
 await press(5);const first=await get(()=>__turf.state().selected);assert(first,'R1 picks somebody up');
 await press(5);assert.notEqual(await get(()=>__turf.state().selected),first,'and again picks up the next');
 await press(4);assert.equal(await get(()=>__turf.state().selected),first,'L1 goes back');
 // The stick points, and pointing shows; R2 goes.
 await p.evaluate(()=>{const s=__turf.state();s.hazards.clear();s.fullCover.clear();s.partialCover.clear();s.units.forEach(u=>{if(u.faction==='enemy')Object.assign(u,{hp:60,maxHp:60});});});
 await press(12);
 assert.equal(await get(()=>__turf.plan()&&__turf.plan().type),'move','pointing at a tile shows the move');
 assert.equal(await get(()=>__turf.state().log.length),0,'and only shows it');
 const at=await get(()=>{const s=__turf.state(),u=s.units.find(q=>q.uid===s.selected);return [u.x,u.y];});
 await press(7);const now=await get(()=>{const u=__turf.state().units.find(q=>q.actedMove);return u&&[u.x,u.y];});
 assert(now&&(now[0]!==at[0]||now[1]!==at[1]),'R2 does what is shown');
 // Cross shows the blow, circle puts it away, cross then R2 lands it.
 await p.waitForTimeout(900);
 await p.evaluate(uid=>{const s=__turf.state(),u=s.units.find(q=>q.uid===uid);Object.assign(s.units.find(q=>q.faction==='enemy'),{x:u.x+1,y:u.y});__turf.select(uid);__turf.repaint();},first);
 await press(0);assert.equal(await get(()=>__turf.plan()&&__turf.plan().type),'attack');
 const blows=()=>get(()=>__turf.state().log.filter(e=>e.type==='attack').length);
 assert.equal(await blows(),0);await press(1);assert.equal(await get(()=>!!__turf.plan()),false,'circle puts it away');
 await press(0);await press(7);assert.equal(await blows(),1,'one blow, once');
 // L2 is held, not pressed.
 await p.waitForTimeout(1200);await press(5);await p.waitForTimeout(400);
 const seat=()=>get(()=>__turf.camera().seat());assert.equal(await seat(),'close');
 await set(6,1);await p.waitForTimeout(300);assert.equal(await seat(),'wide','L2 shows everybody');
 await set(6,0);await p.waitForTimeout(300);assert.equal(await seat(),'close','and lets go');
 // Options opens the menu, circle closes it, and neither reaches the board.
 const log=await get(()=>__turf.state().log.length);
 await press(9);assert.equal(await p.locator('#menu').isVisible(),true);
 await press(1);assert.equal(await p.locator('#menu').isVisible(),false);
 assert.equal(await get(()=>__turf.state().log.length),log);
 assert.match(await p.locator('.card').first().innerHTML(),/<svg/,'the cards show the pad\'s own buttons');
 assert.deepEqual(errors,[]);
 console.log('PASS DualSense: pick up, point, go, show a blow, back out, land it, L2, Options');
}finally{await b.close();}})().catch(e=>{console.error(e);process.exit(1)});
