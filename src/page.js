const fs=require('node:fs'),path=require('node:path');
const read=name=>fs.readFileSync(path.join(__dirname,name),'utf8');
// Public Worker origin, never a key. Keep the API target independent of URL parameters.
const cloudOrigin='https://tradereplay-api.2229577125.workers.dev';
// Embed the same type and licenses in the single-file, Pages, and server builds.
function typesetting(){
 const font=(family,file,weight,range='')=>`@font-face{font-family:"${family}";font-weight:${weight};${range}font-display:swap;src:url(data:font/woff2;base64,${fs.readFileSync(path.join(__dirname,'fonts',file+'.woff2')).toString('base64')}) format("woff2")}`;
 const notices=['ibm-mono','noto-sans-sc','noto-serif-sc'].map(file=>read('fonts/'+file+'-OFL.txt').trim());
 return ['/* '+notices.join('\n')+' */',font('IBM Plex Mono','ibm-mono-400',400),font('IBM Plex Mono','ibm-mono-600',600),
  font('Trade Digits','ibm-mono-400',400,'unicode-range:U+0024,U+0030-0039,U+2212;'),
  font('Noto Sans SC','noto-sans-sc','100 900'),font('Noto Serif SC','noto-serif-sc',700)].join('\n');
}
function page(offline,origin=cloudOrigin){
 const data=offline?JSON.stringify(require('./private')):'null';
 const body=read('template.html').replace('/*STYLES*/',()=>typesetting()+'\n'+read('style.css')+'\n'+read('shift.css'));
 return body.replace('/*SCRIPTS*/',()=>['const LOCAL_LIMITS='+data+';','const CLOUD_ORIGIN='+JSON.stringify(origin)+';', ...['cases.js','engine.js','art.js','cloud.js','shift.js','shift-art.js','shift-ui.js','app.js'].map(read)].join('\n'));
}
module.exports=page;
if(require.main===module){
 const html=page(true),root=path.join(__dirname,'..');
 fs.mkdirSync(path.join(root,'docs'),{recursive:true});
 fs.writeFileSync(path.join(root,'重谈一单.html'),html,'utf8');
 fs.writeFileSync(path.join(root,'docs','index.html'),html,'utf8');
}
