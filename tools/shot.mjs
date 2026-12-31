// node shot.mjs name:place:frames:step[:orbit:lift] ...
import {createRequire} from 'module';const {chromium}=createRequire('/')('playwright');
import fs from 'fs';fs.mkdirSync('shots',{recursive:true});
const W=+process.env.W||1280,Hh=+process.env.H||720,DT=+process.env.DT||.025;
const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:W,height:Hh}});let bad=0;
p.on('console',m=>{if(['error','warning'].includes(m.type())&&!/ReadPixels|GPU stall|ERR_|Automatic fallback/.test(m.text())&&bad++<8)console.log(m.type(),m.text().slice(0,1500))});p.on('pageerror',e=>console.log('PAGEERR',e.message,e.stack?.split('\n')[1]));
await p.addInitScript(()=>{window.MANUAL=1;Object.defineProperty(navigator,'hardwareConcurrency',{value:12})});
const t0=Date.now();await p.goto('file://'+process.cwd()+'/dist/index.html',{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>window.chase,null,{timeout:60000});console.log('load',Date.now()-t0);
for(const a of process.argv.slice(2)){const [n,s,fr,st,o=0,l=0]=a.split(':');const t=Date.now();
 const i=await p.evaluate(async([s,fr,st,o,l,DT,n])=>{const c=chase;c.setStep(+st);c.f.forEach((_,i)=>{c.f[i]=i&&i<=+st?1:0});c.goto(+s);c.look(+o,+l);document.body.classList.add('ready','bare');document.querySelector('canvas').style.transition='none';
  if(+fr<0){for(let i=0;i<900&&c.hero.air<-fr;i++)c.update(DT);for(let i=0;i<4;i++)c.render();}else for(let i=0;i<+fr;i++){c.update(DT);if(i>+fr-8||c.heavy)c.render();}
  if(window.strikeNow&&+st>=7&&n[0]=='L'){strikeNow();c.update(.016);c.render();c.update(.012);c.render();}const u=c.renderer.domElement.toDataURL('image/png');return{u,s:c.hero.s|0,air:c.hero.air.toFixed(2),calls:c.renderer.info.render.calls,tris:c.renderer.info.render.triangles}},[s,fr,st,o,l,DT,n]);
 fs.writeFileSync(`shots/${n}.png`,Buffer.from(i.u.split(',')[1],'base64'));delete i.u;console.log(n,JSON.stringify(i),Date.now()-t+'ms');}
await b.close();
