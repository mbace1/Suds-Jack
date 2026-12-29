// The arcade's short film of 2.0, three places side by side.  node gameoflife/next/tape.mjs <out path, no ending>
import {setTall,Buf,W,H,TOP,ROWS} from './buf.js';import {spawn} from 'child_process';const out=process.argv[2];
setTall(40);const {byId}=await import('./places.js'),{sin}=Math;
const P=[['balloon',2.6,(s,t)=>s.fly?(s.fly>4&&s.fly<6?[116,120]:null):s.fill<1?[90,240]:null],['flies',2,(s,t)=>t%1.1<.2?[90,200]:null],['petal',1,(s,t)=>[84+8*sin(t),206]]].map(([id,skip,aim])=>{const s=new(byId(id).at)(),o={s,aim,t:0,b:new Buf()};o.go=n=>{for(let i=0;i<n;i++){const a=aim(s,o.t);s.step(1/60,a?{x:a[0],y:a[1],down:true}:null,()=>{});o.t+=1/60}};o.go(skip*60);return o});
const f=Buffer.alloc(640*360*4),v=new Uint32Array(f.buffer,f.byteOffset,640*360);v.fill(0xff140d0b);const X=[22,230,438];
const ff=spawn('ffmpeg',['-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgba','-s','640x360','-r','24','-i','-','-an','-c:v','libx264','-preset','slow','-crf','27','-tune','animation','-pix_fmt','yuv420p','-movflags','+faststart',out+'.mp4'],{stdio:['pipe','inherit','inherit']});
for(let n=0;n<24*7;n++){P.forEach((o,k)=>{o.go(n%2?3:2);o.s.draw(o.b);for(let y=0;y<360;y++)v.set(o.b.d.subarray(y*W,y*W+W),y*640+X[k])});if(!ff.stdin.write(Buffer.from(f)))await new Promise(r=>ff.stdin.once('drain',r))}ff.stdin.end();await new Promise(r=>ff.on('close',r));
