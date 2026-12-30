// WATCH, CALL OR PLAY (v51), in a real browser: they show it before they do it,
// a touch takes over in the middle of a turn and leaves you holding their plan,
// one shout runs one round, and what you teach is still there tomorrow.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{const b=await chromium.launch({headless:true,...(process.env.BROWSER_PATH?{executablePath:process.env.BROWSER_PATH}:{})});try{
 const c=await b.newContext({viewport:{width:1194,height:834},hasTouch:true}),p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.addInitScript(()=>{window.P={connected:false,mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:18},()=>({pressed:false,value:0}))};Object.defineProperty(navigator,'getGamepads',{value:()=>[P]});});
 const get=(fn,a)=>p.evaluate(fn,a),until=(fn,a)=>p.waitForFunction(fn,a,{timeout:20000});
 const url=(process.env.TURF_BASE_URL||'http://127.0.0.1:8767')+'/turf/?run=old',mode=()=>get(()=>__turf.crew.mode());
 const start=async()=>{await p.goto(url);await p.locator('#titleStart:not([disabled])').waitFor();assert.equal(await p.locator('#titleNight').isVisible(),(await get(()=>JSON.parse(localStorage.getItem('turf.night')||'1')))>1);await p.tap('#titleStart');await until(()=>__turf.state());};
 await start();assert.equal(await mode(),'play','you play until you say otherwise');
 // Watch: a plan first, with nothing done; then it is done.
 await p.tap('#modeBtn');assert.equal(await mode(),'call');await p.waitForTimeout(350);await p.tap('#modeBtn');assert.equal(await mode(),'watch');
 await until(()=>__turf.plan()&&__turf.plan().by==='crew');
 assert.equal(await get(()=>__turf.state().log.length),0,'they show it before they do it');
 assert.match(await p.locator('#strip').innerText(),/Reed,[\s\S]*Take over/);
 await until(()=>__turf.state().log.length>0);
 // A touch on the board, mid-turn: yours, with what they were about to do in hand.
 await until(()=>__turf.plan()&&__turf.plan().by==='crew'&&__turf.plan().type!=='done');
 const held=await get(()=>({uid:__turf.plan().uid,type:__turf.plan().type,n:__turf.state().log.length}));
 await get(()=>__turf.tap(6,6));
 assert.equal(await mode(),'play');assert.deepEqual(await get(()=>({uid:__turf.plan().uid,type:__turf.plan().type,n:__turf.state().log.length})),held,'and nothing was given on the way');
 await p.waitForTimeout(1300);assert.equal(await get(()=>__turf.state().log.length),held.n,'they have stopped');
 await p.tap('#confirmBtn');assert(await get(n=>__turf.state().log.length>n,held.n),'your confirm does it');
 // The menu holds everything still.
 await get(()=>__turf.crew.set('watch'));await p.tap('#menuBtn');const still=await get(()=>__turf.state().log.length);await p.waitForTimeout(1500);
 assert.equal(await get(()=>__turf.state().log.length),still,'the menu holds them');await p.tap('#menuResume');
 // Call: asks, shows, goes, and asks again next round.
 await get(()=>{__turf.crew.set('play');__turf.boot(3);__turf.crew.set('call');});await until(()=>__turf.crew.asking());
 assert.deepEqual(await p.locator('.card .nm').allInnerTexts(),['Push','Hold','Get out','That one','Say nothing']);
 await p.waitForTimeout(1200);assert.equal(await get(()=>__turf.state().log.length),0,'they wait for the word');
 await p.tap('[data-control="call-that"]');const first=await p.locator('[data-control="call-that"] .sub').innerText();await p.waitForTimeout(350);
 await p.tap('[data-control="call-that"]');assert.notEqual(await p.locator('[data-control="call-that"] .sub').innerText(),first,'again picks the next rival');
 await p.tap('[data-control="call-hold"]');assert.match(await p.locator('#strip').innerText(),/holding/);await p.tap('#confirmBtn');
 await until(()=>__turf.state().round===2&&__turf.crew.asking());
 assert.equal(await get(()=>__turf.state().log.filter(e=>e.type==='move'&&__turf.state().units.find(u=>u.uid===e.uid).faction==='player').length),0,'Hold: nobody walked');
 // The lesson: seen by hand, offered once, taught, and kept.
 await get(()=>{__turf.crew.set('play');__turf.boot(3);});
 await get(()=>{const s=__turf.state();s.units.filter(u=>u.faction==='enemy').forEach((u,i)=>Object.assign(u,{x:12,y:i,hp:9,maxHp:9}));s.hazards.clear();const k=s.units.find(u=>u.defId==='knuckle'),f=s.units.find(u=>u.defId==='grunt_smoke');Object.assign(k,{x:10,y:7});Object.assign(f,{x:11,y:7});s.fullCover.add('12,7');s.fullCover.add('9,7');__turf.select(k.uid);__turf.arm('strike');});
 await p.waitForTimeout(350);await p.tap('#confirmBtn');assert.equal(await get(()=>(__turf.seen().knuckle||{}).shove),1,'a shove by hand is seen');
 await p.waitForTimeout(900);await get(()=>__turf.finish('lose'));await p.locator('.lesson').waitFor();
 assert.match(await p.locator('.lesson').innerText(),/Knuckle saw you shove/);if(process.env.SHOT)await p.screenshot({path:process.env.SHOT});
 assert.equal(await p.locator('.lesson').count(),1);await p.tap('.lesson .bigBtn');assert.deepEqual(await get(()=>__turf.notebook().knuckle),['shove']);
 assert.equal(await p.locator('.lesson').count(),0);assert.match(await p.locator('.book').innerText(),/Knuckle/);
 await start();assert.deepEqual(await get(()=>__turf.notebook().knuckle),['shove'],'and it is still there after closing the page');
 // Winning lets you stay for a harder night.
 await get(()=>__turf.finish('win'));await p.locator('#resultRepeat').waitFor();assert.match(await p.locator('#resultRepeat').innerText(),/night 2/);
 await p.tap('#resultRepeat');await p.waitForTimeout(300);assert.equal(await get(()=>__turf.night()),2);assert.equal(await get(()=>__turf.state().reinforcements.length),2);
 // The pad: a short Create changes who gives the orders, R2 takes over.
 const press=async i=>{await get(i=>{P.connected=true;P.buttons[i]={pressed:true,value:1};},i);await p.waitForTimeout(110);await get(i=>{P.buttons[i]={pressed:false,value:0};},i);await p.waitForTimeout(160);};
 await get(()=>{P.connected=true;});await p.waitForTimeout(150);await press(8);assert.equal(await mode(),'call');await until(()=>__turf.crew.asking());await press(0);assert.equal(await get(()=>__turf.plan()&&__turf.plan().by),'crew');
 await press(1);await press(8);assert.equal(await mode(),'watch');await until(()=>__turf.plan()&&__turf.plan().by==='crew');await press(7);assert.equal(await mode(),'play');
 // Nowhere else, yet.
 await get(()=>{__turf.setSequenceIndex(1);__turf.boot(1);});assert.equal(await p.locator('#modeBtn').isVisible(),false);
 assert.deepEqual(errors,[]);console.log('PASS crew: shown first, taken over mid-turn, one shout a round, taught and kept, more nights, the pad');
}finally{await b.close();}})().catch(e=>{console.error(e);process.exit(1)});
