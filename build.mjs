import {buildSync} from 'esbuild';import fs from 'fs';
const last=+process.argv[2]||8;
const lib=buildSync({entryPoints:['lib.js'],bundle:true,minify:true,format:'iife',globalName:'THREE',write:false,legalComments:'none'}).outputFiles[0].text;
const files=fs.readdirSync('src').sort().filter(f=>!/^[1-8]\d-/.test(f)||+f[0]<=last);
const src=`const LAST_STEP=${last};\n`+files.map(f=>fs.readFileSync('src/'+f,'utf8')).join('\n');
const out=fs.readFileSync('template.html','utf8').replace('@@LIB@@',()=>lib).replace('@@SRC@@',()=>src);
fs.mkdirSync('dist',{recursive:true});fs.writeFileSync('dist/index.html',out);console.log(files.join(' '),(out.length/1024|0)+' KB');
