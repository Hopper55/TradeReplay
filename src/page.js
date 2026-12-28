const fs=require('node:fs'),path=require('node:path');
const read=name=>fs.readFileSync(path.join(__dirname,name),'utf8');
// Public Worker origin, never a key. Keep the API target independent of URL parameters.
const cloudOrigin='https://tradereplay-api.2229577125.workers.dev';
function page(offline,origin=cloudOrigin){
 const data=offline?JSON.stringify(require('./private')):'null';
 const body=read('template.html').replace('/*STYLES*/',()=>read('style.css'));
 return body.replace('/*SCRIPTS*/',()=>['const LOCAL_LIMITS='+data+';','const CLOUD_ORIGIN='+JSON.stringify(origin)+';', ...['cases.js','engine.js','art.js','cloud.js','app.js'].map(read)].join('\n'));
}
module.exports=page;
if(require.main===module){
 const html=page(true),root=path.join(__dirname,'..');
 fs.mkdirSync(path.join(root,'docs'),{recursive:true});
 fs.writeFileSync(path.join(root,'重谈一单.html'),html,'utf8');
 fs.writeFileSync(path.join(root,'docs','index.html'),html,'utf8');
}
