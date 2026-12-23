// Bakes TURF's animated fighters: one pixel sheet per fighter, two facings.
//
//   NODE_PATH=$(npm root -g) node turf/tools/bodies/bake.cjs <piritori-eden checkout> [id …]
//
// The bodies and the skeleton are Piritori's Night Shift ones; the build,
// weapons, clothes and poses are set here and in page.html, through TURF's own
// board camera and its own pixel cut (js/mstcut.js). What ships is the sheets
// in art-src/sprites/bodies/, so the game needs neither three.js nor the .glb.
const http=require('http'),fs=require('fs'),path=require('path'),{chromium}=require('playwright');
const TURF=path.resolve(__dirname,'../..'),R={pir:process.argv[2],turf:TURF,x:__dirname},OUT=TURF+'/art-src/sprites/bodies';
const FIGHTERS=require('./fighters.json');
const M={'.js':'text/javascript','.html':'text/html','.glb':'model/gltf-binary','.png':'image/png','.json':'application/json'};
if(!R.pir||!fs.existsSync(R.pir+'/web/fight-module/body.js')){console.error('First argument must be a piritori-eden checkout.');process.exit(1);}
const s=http.createServer((q,w)=>{const [,a,...b]=q.url.split('?')[0].split('/');const f=path.join(R[a]||'/nope',b.join('/'));fs.readFile(f,(e,d)=>{if(e){w.writeHead(404);return w.end();}w.writeHead(200,{'content-type':M[path.extname(f)]||'application/octet-stream'});w.end(d);});}).listen(0,async()=>{
  const b=await chromium.launch({args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});fs.mkdirSync(OUT,{recursive:true});
  const want=process.argv.slice(3),jobs=Object.entries(FIGHTERS).filter(([id])=>!want.length||want.includes(id));let bad=0;
  await Promise.all([0,1,2,3].map(async()=>{for(let j;(j=jobs.shift());){const [id,spec]=j,p=await b.newPage();p.on('pageerror',e=>{bad++;console.log('ERR',id,e.message);});
    await p.goto(`http://127.0.0.1:${s.address().port}/x/page.html`);await p.waitForFunction(()=>window.ready,null,{timeout:20000});
    const o=await p.evaluate(a=>bake(a),spec).catch(e=>{bad++;console.log('ERR',id,e.message);});if(o){fs.writeFileSync(`${OUT}/${id}.png`,Buffer.from(o.png.split(',')[1],'base64'));console.log(id,'stands',o.ref,'px raw; clipped edge pixels',o.lost);}await p.close();}}));
  await b.close();s.close();process.exitCode=bad?1:0;});
