// Probe, not a pipeline: C's bodies and poses through TURF's camera and pixel cut.
//   NODE_PATH=$(npm root -g) node turf/tools/body-probe/run.cjs <piritori-eden checkout> <out dir>
const http=require('http'),fs=require('fs'),path=require('path'),{chromium}=require('playwright');const R={pir:process.argv[2],turf:path.resolve(__dirname,'../..'),x:__dirname};
const M={'.js':'text/javascript','.html':'text/html','.glb':'model/gltf-binary','.png':'image/png','.json':'application/json'};
const s=http.createServer((q,w)=>{const [,a,...b]=q.url.split('?')[0].split('/');const f=path.join(R[a]||'/nope',b.join('/'));fs.readFile(f,(e,d)=>{if(e){w.writeHead(404);return w.end();}w.writeHead(200,{'content-type':M[path.extname(f)]||'application/octet-stream'});w.end(d);});}).listen(0,async()=>{
const b=await chromium.launch({args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
const OUT=process.argv[3];fs.mkdirSync(OUT,{recursive:true});const jobs=[['muscle','baseball-bat','enemy',0],['raver','folding-knife','enemy',0],['driver','first-handgun','player',0],['enforcer','','enemy',0],['driver','','player',1]];
await Promise.all(jobs.map(async j=>{const p=await b.newPage();p.on('pageerror',e=>console.log('ERR',e.message));await p.goto(`http://127.0.0.1:${s.address().port}/x/page.html`);await p.waitForFunction(()=>window.ready);const o=await p.evaluate(a=>make(...a),j);const k=`${j[0]}${j[3]?'-rear':''}`;fs.writeFileSync(`${OUT}/${k}.png`,Buffer.from(o.png.split(',')[1],'base64'));fs.writeFileSync(`${OUT}/${k}-raw.png`,Buffer.from(o.raw.split(',')[1],'base64'));fs.writeFileSync(`${OUT}/${k}.json`,JSON.stringify({...o,png:0,raw:0}));console.log(k,o.n,'frames, stand',o.stand,'px, cut',o.ms,'ms, cell',o.cell.toFixed(1));}));
await b.close();s.close();});
