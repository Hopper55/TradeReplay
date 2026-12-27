const fs=require('node:fs'),path=require('node:path');
const read=name=>fs.readFileSync(path.join(__dirname,name),'utf8');
function page(offline){
 const data=offline?JSON.stringify(require('./private')):'null';
 const body=read('template.html').replace('/*STYLES*/',()=>read('style.css'));
 return body.replace('/*SCRIPTS*/',()=>['const LOCAL_LIMITS='+data+';', ...['cases.js','engine.js','art.js','app.js'].map(read)].join('\n'));
}
module.exports=page;
if(require.main===module)fs.writeFileSync(path.join(__dirname,'..','重谈一单.html'),page(true),'utf8');
