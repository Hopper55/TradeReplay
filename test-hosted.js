'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),{once}=require('node:events');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {hosted,clientIP}=require('./cloud-server'),singleQuota=require('./src/single-quota');
const code='TR-'+require('node:crypto').randomBytes(12).toString('hex');
const origin='https://demo.example.org';
const gh='https://hopper55.github.io';
const offer={op:'respond',intent:'offer',id:'cup',text:'十美元含礼盒和运费',t:{p:1000,fee:true,add:true},history:[]};

async function demo(t,extra={}){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'tradereplay-test-'));
 const env={TR_ACCESS_CODE:code,DEEPSEEK_API_KEY:'sample-ephemeral',TR_PUBLIC_ORIGIN:origin,TR_DATA_DIR:dir,...extra};
 let now=Date.parse('2026-01-01T15:59:59Z'),calls=0,app,base;
 const transport=async()=>{
  calls++;
  return {ok:true,json:async()=>({choices:[{message:{content:'{"en":"The packaging matters.","zh":"包装很重要。"}'}}]})};
 };
 async function restart(){
  if(app){app.close();await once(app,'close')}
  app=hosted({env,transport,clock:()=>now});
  app.listen(0,'127.0.0.1');await once(app,'listening');
  base='http://127.0.0.1:'+app.address().port;
 }
 t.after(async()=>{
  if(app?.listening){app.close();await once(app,'close')}
  for(const file of fs.readdirSync(dir))if(/^usage\.sqlite(-journal|-wal|-shm)?$/.test(file))fs.unlinkSync(path.join(dir,file));
  fs.rmdirSync(dir);
 });
 await restart();
 const post=(d,headers={},method='POST')=>fetch(base+'/api/trade',{method,headers:{
  origin,authorization:'Bearer '+code,'content-type':'application/json',...headers
 },body:method==='POST'?JSON.stringify(d):undefined});
 return {get:p=>fetch(base+p),post,restart,dir,advance:ms=>{now+=ms},calls:()=>calls};
}
test('单机站点限制公开路径和来源，网页中没有服务端凭据',async t=>{
 const a=await demo(t);
 const r=await a.get('/');
 assert.equal(r.status,200);
 const html=await r.text();
 assert.ok(html.includes('const CLOUD_ORIGIN="self"'));
 assert.ok(!html.includes(code)&&!html.includes('sample-ephemeral'));
 assert.equal(await (await a.get('/healthz')).text(),'ok');
 for(const p of ['/.env','/src/gateway.js','/api/setup','/api/off','/data/usage.sqlite']){
  assert.equal((await a.get(p)).status,404);
 }
 const pre=await a.post(null,{origin:gh},'OPTIONS');
 assert.equal(pre.status,204);assert.equal(pre.headers.get('access-control-allow-origin'),gh);
 assert.equal((await a.post(offer,{origin:'https://other.example.org'})).status,403);
 assert.equal((await a.post(offer,{authorization:'Bearer invalid'})).status,401);
 assert.equal((await a.post({large:'x'.repeat(12500)})).status,413);
 assert.equal(a.calls(),0);
});
test('服务重启不恢复已消耗额度，跨日恢复，并发请求不突破总额',async t=>{
 const a=await demo(t,{TR_DAILY_LIMIT:'3'});
 assert.equal((await a.post(offer,{origin:gh})).status,200);
 await a.restart();
 assert.equal((await (await a.post({op:'connect'})).json()).usage.remaining,2);
 const results=await Promise.all(Array.from({length:12},()=>a.post(offer)));
 assert.equal(results.filter(r=>r.status===200).length,2);
 assert.equal(results.filter(r=>r.status===429).length,10);
 assert.equal(a.calls(),3);
 a.advance(1000);
 assert.equal((await (await a.post({op:'connect'})).json()).usage.remaining,3);
 const db=fs.readFileSync(path.join(a.dir,'usage.sqlite'));
 for(const s of [code,'sample-ephemeral',offer.text,'127.0.0.1'])assert.ok(!db.includes(s));
});
test('分钟额度分开统计，同一网络内拒绝多余请求，默认忽略随请求传入的转发头',async t=>{
 const a=await demo(t,{TR_MINUTE_LIMIT:'1',TR_DAILY_LIMIT:'5'});
 assert.equal((await a.post(offer)).status,200);
 const refused=await a.post(offer,{'x-vercel-forwarded-for':'192.0.2.4','x-forwarded-for':'192.0.2.1'});
 assert.equal(refused.status,429);
 assert.equal((await refused.json()).usage.remaining,4);
 assert.equal(a.calls(),1);
 assert.equal(clientIP({headers:{'x-forwarded-for':'1.2.3.4, 192.0.2.2:8080'},socket:{}},true),'192.0.2.2');
 const q=singleQuota(':memory:',{TR_ACCESS_CODE:code,TR_MINUTE_LIMIT:'1'},()=>1000);
 assert.equal(q('ip1').remaining,299);assert.equal(q('ip1').reason,'minute');
 assert.equal(q('ip2').remaining,298);q.close();
});
test('Azure 主机名可作为安全来源，未配置密钥时仍可打开网页但不能调用 AI',async t=>{
 const a=await demo(t,{TR_PUBLIC_ORIGIN:'',WEBSITE_HOSTNAME:'test-app.azurewebsites.net',DEEPSEEK_API_KEY:''});
 assert.equal((await a.get('/')).status,200);
 assert.equal((await a.post(offer,{origin:'https://test-app.azurewebsites.net'})).status,503);
 assert.equal(a.calls(),0);
 assert.throws(()=>hosted({env:{TR_PUBLIC_ORIGIN:'http://insecure.example.com'}}));
});
