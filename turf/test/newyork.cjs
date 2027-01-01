// The New York night in a browser, with a DualSense and with a finger: the crew,
// the tape, a pass shown before it is done, how a strike is changed, what you
// take away, and that nothing on the way throws.
const assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{const b=await chromium.launch();let n=0;const ok=t=>{n++;console.log('  ok  '+t);};
 const url=(process.env.TURF_BASE_URL||'http://127.0.0.1:8767')+'/turf/',errors=[];
 const ready=p=>p.waitForFunction(()=>window.__turf&&!document.getElementById('titleStart').disabled);
 {const c=await b.newContext({viewport:{width:1194,height:834}});
 await c.addInitScript(()=>{const v={connected:true,index:0,mapping:'standard',id:'DualSense',axes:[0,0,0,0],buttons:Array.from({length:18},()=>({pressed:false,value:0}))};navigator.getGamepads=()=>[v];window.__pad=v;});
 const p=await c.newPage();p.on('pageerror',e=>errors.push(e.message));const get=f=>p.evaluate(f);
 const press=async i=>{await p.evaluate(i=>{__pad.buttons[i]={pressed:true,value:1};},i);await p.waitForTimeout(140);await p.evaluate(i=>{__pad.buttons[i]={pressed:false,value:0};},i);await p.waitForTimeout(160);};
 await p.goto(url);await ready(p);assert.match(await p.textContent('#ver'),/^v\d+$/);
 await p.click('#titlePeople');assert.equal(await p.locator('.who').count(),9);assert.equal(await p.locator('.who:disabled').count(),6);assert.equal(await p.locator('.who.on').count(),3);
 assert.match(await p.textContent('#personCard'),/3 nights left/);assert.equal(await p.locator('#titleStart').isVisible(),true);await press(1);assert.ok(await p.locator('#people').isHidden());ok('three to start with, six more to meet, and circle gets out again');
 await p.focus('#titleStart');await press(0);await p.waitForFunction(()=>__turf.state());assert.equal(await get(()=>__turf.state().encounterId),'rooftops');
 assert.ok(await p.locator('#intro').isVisible());assert.match(await p.textContent('#introTop'),/Tape 1 of 4/);await p.waitForSelector('#intro',{state:'hidden'});ok('the night opens on the roof, off a tape');
 const u=await get(()=>{const u=__turf.state().units[0];return{name:u.defId,arm:u.weapon.id,dodge:u.dodge,hp:u.maxHp};});assert.deepEqual([u.name,u.arm],['reed','pipe']);assert.ok(u.dodge>.2);ok('they hold what is theirs, and their gift is on them');
 await get(()=>__turf.select('p0'));await p.waitForTimeout(500);await press(0);let q=await get(()=>{const q=__turf.plan();return q&&{t:q.targetUid,ways:q.ways.length,passes:q.forecast.passes,cards:[...document.querySelectorAll('#cards .card .nm')].map(e=>e.textContent)};});
 assert.ok(q&&q.passes>0,JSON.stringify(q));assert.ok(q.cards.some(t=>/Send them/.test(t))&&q.cards.some(t=>/Aim: Body/.test(t)));assert.match(await p.textContent('#stripText'),/sends? them on/);ok('the first strike on offer already sends somebody on, and says who does it');
 const end=()=>get(()=>{const q=__turf.plan();return JSON.stringify(q.ways[q.way].end);}),first=await end();await press(2);assert.notEqual(await end(),first);ok('square sends them another way');
 await press(3);assert.equal(await get(()=>__turf.plan().aim),'legs');assert.match(await p.textContent('#stripText'),/slower/);for(let i=0;i<3;i++)await press(3);assert.equal(await get(()=>__turf.plan().aim),'body');ok('triangle aims somewhere else, and comes round again');
 const said=await end(),t=q.t;await press(7);await p.waitForFunction(()=>__turf.state().log.some(e=>e.type==='attack'));
 const did=await p.evaluate(t=>{const s=__turf.state(),a=s.log.find(e=>e.type==='attack'),e=s.units.find(u=>u.uid===t);return{hit:a.hit,at:JSON.stringify({x:e.x,y:e.y}),passed:s.log.some(q=>q.type==='pass')};},t);if(did.hit){assert.ok(did.passed);assert.equal(did.at,said);}ok('R2 does exactly that');
 await p.waitForTimeout(1500);
 {const who=await get(()=>__turf.state().units.find(u=>u.faction==='player'&&u.hp>0&&!u.actedAction).uid);await p.click(`[data-control="unit-${who}"]`);await p.waitForTimeout(300);const roll=p.locator('[data-control="ability-roll"]');assert.ok(await roll.isEnabled());await roll.click();await p.waitForTimeout(300);
  if(!await get(()=>__turf.plan()?.id==='roll')){const to=await get(()=>{const s=__turf.state(),u=s.units.find(q=>q.uid===s.selected);for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1],[2,0],[-2,0],[0,2],[0,-2],[1,1],[-1,-1],[1,-1],[-1,1]]){const x=u.x+dx,y=u.y+dy;if(x>=0&&y>=0&&x<s.grid.cols&&y<s.grid.rows&&!s.fullCover.has(`${x},${y}`)&&!s.hazards.has(`${x},${y}`)&&!s.units.some(q=>q.hp>0&&q.x===x&&q.y===y))return __turf.at(x,y);}});await p.mouse.click(to.x,to.y);await p.waitForTimeout(300);}
  assert.equal(await get(()=>__turf.plan()?.id),'roll');assert.match(await p.textContent('#stripText'),/Roll/);assert.deepEqual(errors,[]);await p.keyboard.press('Escape');await p.keyboard.press('Escape');ok('a roll is shown before it is done, with its name on it');}
 await get(()=>__turf.finish('win'));await p.waitForSelector('#result:not([hidden])');assert.ok(await p.locator('#resultAgain').isDisabled());assert.match(await p.textContent('#levelUps'),/Sledge wants in/);
 for(let i=0;i<6&&await p.locator('#resultAgain').isDisabled();i++){await p.locator('#levelUps .offerBtn').first().focus();await press(0);}
 assert.ok(await p.locator('#resultAgain').isEnabled());ok('one thing is taken before moving on, and somebody new is met');
 for(const id of ['high-steel','last-train','end-of-the-line']){await p.locator('#resultAgain').focus();await press(0);await p.waitForFunction(id=>__turf.state().encounterId===id,id);await p.waitForTimeout(400);
  assert.equal(await p.locator('#backdrop').isVisible(),id!=='high-steel');await p.click('#endTurnBtn');await p.waitForFunction(()=>{const s=__turf.state();return s.result||(s.turn==='player'&&s.round>1);},null,{timeout:45000});
  await get(()=>__turf.finish('win'));await p.waitForSelector('#result:not([hidden])');for(let i=0;i<8&&await p.locator('#resultAgain').isDisabled();i++)await p.locator('#levelUps .offerBtn').first().click();}
 assert.match(await p.textContent('#resultTitle'),/END OF THE LINE/);ok('high steel, train and the Conductor each get through a round, and the night ends');
 // The house, on a pad alone: home again, walk the wall of faces, swap somebody, out.
 assert.ok(await get(()=>{const d=JSON.parse(localStorage.getItem('turf.house'));return __turf.state().units.filter(u=>u.faction==='player'&&u.hp>0).every(u=>JSON.stringify(d.people.find(q=>q.id===u.defId).learned)===JSON.stringify(u.abilities));}),'what was picked on the last screen is kept');
 {const home=await get(()=>{const h=__turf.house();return {nights:h.nights,free:h.people.filter(q=>q.state==='home').length,behind:h.people.filter(q=>q.nights===1).length};});assert.equal(home.nights,1);assert.ok(home.free>=3&&home.behind>=1);
 await p.locator('#resultAgain').focus();await press(0);assert.ok(await p.locator('#people').isVisible());assert.match(await p.textContent('#peopleTop'),/1 night behind you/);assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('turf.house')).nights),1);
 {const w=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('turf.worn')||'{}')),id=await p.evaluate(()=>document.querySelector('.who.on').dataset.id);await p.locator(`.who[data-id="${id}"]`).focus();await press(2);const one=(await w())[id];assert.ok(one);assert.match(await p.textContent('#jacketBtn'),/Learns/);assert.ok(await p.locator(`.who[data-id="${id}"] .coat`).isVisible());await press(2);assert.notEqual((await w())[id],one);ok('square puts a jacket on whoever goes out, and round the rail to the next');for(let i=0;i<6&&(await w())[id];i++)await press(2);assert.ok(!(await w())[id]);await p.locator('#peopleDone').focus();}
 const face=()=>p.evaluate(()=>document.activeElement.dataset.id||document.activeElement.id);assert.equal(await face(),'peopleDone');
 await press(13);const first=await face();assert.notEqual(first,'peopleDone');await press(14);const second=await face();assert.notEqual(second,first);assert.equal(await p.locator('.who.look').getAttribute('data-id'),second,'the one you are on is the one in full');
 await press(15);assert.equal(await face(),first,'left and then right is where you were');
 const out=p.locator('.who.home:not(.on)').first(),swap=await out.getAttribute('data-id');await out.focus();await press(0);assert.ok(await p.locator(`.who.on[data-id="${swap}"]`).count());assert.equal(await p.locator('.who.on').count(),3);
 for(const s of ['#houseBar','#peopleList','#personCard']){const r=await p.locator(s).boundingBox();assert.ok(r.x>=0&&r.x+r.width<=p.viewportSize().width&&r.y+r.height<=p.viewportSize().height,s);}
 // Two who stay in bring somebody up: said with square, shown in full, swapped, and kept.
 const stay=await p.evaluate(()=>[...document.querySelectorAll('.who:not(.on):not(.lost):not(:disabled)')].map(b=>b.dataset.id).slice(0,2));assert.equal(stay.length,2);
 for(const id of stay){await p.locator(`.who[data-id="${id}"]`).focus();await press(2);assert.equal(await face(),id);}
 const plan=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('turf.house')).raising),before=await plan();assert.deepEqual(before.by,stay);assert.match(await p.textContent('#raising'),/Ready when you get home/);
 await p.locator('#raiseSwap').focus();await press(0);const after=await plan();assert.deepEqual(after.by,[...stay].reverse());assert.equal(await face(),'raiseSwap');
 {const r=await p.locator('#raising').boundingBox();assert.ok(r.y+r.height<=p.viewportSize().height);}ok('two who stay in bring somebody up: square says so, the screen shows who, and one button swaps what they give');
 await press(1);assert.ok(await p.locator('#people').isHidden());await p.reload();await ready(p);assert.deepEqual(await plan(),after,'closing the game in between changes nothing');await p.focus('#titlePeople');await press(0);assert.deepEqual(await plan(),after);assert.equal(await p.locator('.who.teach').count(),2);ok('and it is still agreed after the game is closed and opened again');
 await press(1);await p.focus('#titleStart');await press(0);await p.waitForFunction(()=>__turf.state()&&__turf.state().encounterId==='rooftops'&&document.getElementById('people').hidden);assert.ok(await p.evaluate(id=>__turf.state().units.some(u=>u.defId===id),swap));ok('home again: the house is one wide screen, walked and changed on the pad, and triangle goes out');}
 // Barely standing is set up; the night is then lost by playing it: ending turns until they win.
 await p.waitForSelector('#intro',{state:'hidden'});await get(()=>{for(const u of __turf.state().units)if(u.faction==='player'){u.hp=1;u.dodge=0;u.counter=0;}});
 for(let i=0;i<8&&await p.locator('#result').isHidden();i++){await p.click('#endTurnBtn');await p.waitForFunction(r=>{const s=__turf.state();return !document.getElementById('result').hidden||(!s.result&&s.turn==='player'&&s.round>r);},await get(()=>__turf.state().round),{timeout:30000});}
 assert.equal(await get(()=>__turf.state().result),'lose');{const d=await p.evaluate(()=>JSON.parse(localStorage.getItem('turf.house'))),k=d.people.find(q=>q.came==='raised');assert.ok(k&&!d.raising);assert.match(await p.textContent('#result'),new RegExp(k.name+' is ready'));}ok('win or lose, they are ready when the others get home');
 // The old blocks after a night out: they know nothing of the house, and the crew can stand.
 await p.goto(url+'?run=old');await ready(p);await p.click('#titleStart');await p.waitForFunction(()=>__turf.state());assert.ok(await get(()=>__turf.state().units.filter(u=>u.faction==='player').every(u=>u.hp>0&&u.hp===u.maxHp&&u.level===1)));ok('the old blocks still start as they always did');
 await c.close();}
 {const c=await b.newContext({viewport:{width:844,height:390},hasTouch:true,isMobile:true,deviceScaleFactor:2});const p=await c.newPage();p.on('pageerror',e=>errors.push(e.message));await p.goto(url);await ready(p);await p.tap('#titleStart');await p.waitForFunction(()=>__turf.state());await p.waitForTimeout(1600);
 const tap=async(x,y)=>{const a=await p.evaluate(([x,y])=>__turf.at(x,y),[x,y]);await p.touchscreen.tap(a.x,a.y-6);await p.waitForTimeout(420);};
 await tap(2,5);assert.equal(await p.evaluate(()=>__turf.state().selected),'p0');await tap(3,4);const w=await p.evaluate(()=>{const q=__turf.plan();return q&&q.ways&&q.ways.length;});assert.ok(w>1);
 const other=await p.evaluate(()=>{const q=__turf.plan();return q.ways.findIndex((w,i)=>i!==q.way&&!__turf.state().units.some(u=>u.hp>0&&u.x===w.end.x&&u.y===w.end.y)&&w.end.x<6&&w.end.y<8);});
 if(other>=0){await p.locator('[data-control="way"]').tap();await p.waitForTimeout(300);assert.ok(await p.evaluate(()=>__turf.plan().way)>0);}ok('and a thumb on a phone held sideways can do the same');await c.close();}
 assert.deepEqual(errors,[]);console.log(`${n} checks passed`);await b.close();})().catch(e=>{console.error(e);process.exit(1);});
