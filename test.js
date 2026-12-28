'use strict';
// node test.js — no network, no real credentials, no installation (Node >= 20).
const test=require('node:test'),assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const R=require('./src/engine'),cases=require('./src/cases'),limits=require('./src/private'),ai=require('./src/deepseek');
const {cup,bag}=cases;
const t=(p,fee=true,add=true)=>({p,fee,add});
const judge=(c,x)=>R.judge(c,x,limits[c.id]),net=(c,x)=>R.calc(c,x).net;
const read=f=>fs.readFileSync(path.join(__dirname,f),'utf8');

test('初始订单、礼盒包运、自提和费用分解',()=>{
 assert.equal(net(cup,R.original(cup)),150000);
 assert.equal(net(cup,t(1000)),-10000);
 assert.equal(net(cup,t(1000,false)),90000);
 const delta=net(cup,t(1000,false))-net(cup,t(1000));
 const more=judge(cup,t(1000,false)).spend-judge(cup,t(1000)).spend;
 assert.equal(delta,100000);assert.equal(more,80000);assert.equal(delta-more,20000);
});
test('10.10 保本、10.90 达标、10.91 被拒，去掉定制不成交',()=>{
 assert.equal(net(cup,t(1010)),0);assert.equal(net(cup,t(1090)),80000);
 assert.equal(judge(cup,t(1090)).kind,'ok');assert.equal(judge(cup,t(1091)).kind,'over');
 assert.equal(judge(cup,t(1000,true,false)).kind,'missing');
 assert.equal(judge(cup,t(1011,false)).kind,'over');
});
test('帆布袋原价加急、延长交期和提价三种方案',()=>{
 assert.equal(net(bag,t(640)),-20000);assert.equal(net(bag,t(640,false)),110000);
 assert.equal(net(bag,t(690)),80000);assert.equal(judge(bag,t(691)).kind,'over');
 assert.equal(judge(bag,t(640,false,false)).kind,'missing');
});
test('独立练习满分与漏项扣分',()=>{
 const a={extra:90000,fee:130000,income:1280000,cost:1300000,net:-20000,result:110000,message:'原价含加印，21天交货。',terms:t(640,false)};
 assert.equal(R.score(bag,a),10);assert.equal(R.score(bag,{...a,fee:0}),8);
 assert.equal(R.score(bag,{...a,terms:t(691),result:82000}),9);
 assert.equal(R.score(bag,{...a,result:80000}),9);
 assert.equal(R.score(bag,{...a,terms:t(690),result:80000}),10);
 assert.equal(R.score(bag,{...a,terms:t(640,false,false),result:200000}),9);
});
test('金额只认正数和至多两位小数',()=>{
 for(const v of ['0','-1','','10.901','NaN','1e3'])assert.equal(R.price(v),null);
 assert.equal(R.price('10.9'),1090);assert.equal(R.price('6.40'),640);
 assert.throws(()=>R.calc(bag,t(10.10)));assert.throws(()=>R.calc(cup,t(0)));
});
test('快捷回复与上下文继承',()=>{
 for(const c of [cup,bag]){
  assert.equal(R.interpret(c,c.ask).intent,'ask');
  assert.deepEqual(R.interpret(c,c.accept).terms,R.start(c));
  assert.deepEqual(R.interpret(c,c.alternative).terms,t(c.initial,false));
  assert.equal(R.interpret(c,c.accept,t(1111,false,false)).terms.fee,true);
  assert.equal(R.interpret(c,c.ask).needsConfirm,false);
 }
 assert.equal(R.interpret(cup,'请问你们有签约货代吗？').intent,'ask');
 assert.equal(R.interpret(cup,'能包运费吗？').intent,'ask');
 assert.equal(R.interpret(cup,'不接受').intent,'chat');
 assert.equal(R.interpret(cup,'不接受').needsConfirm,true);
 assert.equal(R.interpret(cup,'不接受这个价格').intent,'stop');
 assert.equal(R.interpret(cup,'放弃').intent,'stop');
 assert.deepEqual(R.interpret(cup,'We offer $10.90 with shipping included.').terms,t(1090));
 assert.deepEqual(R.interpret(cup,'每只 10 美元，买家承担运费，含礼盒。').terms,t(1000,false));
});
test('自然语言问答式报价也能读出单价与条款',()=>{
 const q1=R.interpret(cup,'10.90含礼盒包运可以吗？');
 assert.equal(q1.intent,'offer');assert.deepEqual(q1.terms,t(1090));assert.equal(q1.confidence,'high');assert.equal(q1.needsConfirm,false);
 const q2=R.interpret(cup,'能10.90包运吗？');
 assert.equal(q2.intent,'offer');assert.deepEqual(q2.terms,t(1090));
 for(const s of ['Can we do USD 10.90 with boxes and shipping?','I can do 10.90 including boxes and shipping.','How about 10.85 with boxes?','Let\'s do 10.5 with gift box, buyer pays freight.','10.90 with boxes and buyer pays freight']){
  const r=R.interpret(cup,s);
  assert.equal(r.intent,'offer',s);assert.equal(r.terms.add,true,s);assert.equal(r.terms.add?r.terms.add:true,true,s);
 }
 assert.deepEqual(R.interpret(cup,'Can we do USD 10.90 with boxes and shipping?').terms,t(1090));
 assert.deepEqual(R.interpret(cup,'I can do 10.90 including boxes and shipping.').terms,t(1090));
 assert.deepEqual(R.interpret(cup,'How about 10.85 with boxes?').terms,t(1085));
 assert.deepEqual(R.interpret(cup,'Let\'s do 10.5 with gift box, buyer pays freight.').terms,t(1050,false,true));
 assert.deepEqual(R.interpret(cup,'10.90 with boxes and buyer pays freight').terms,t(1090,false,true));
});
test('否定转折取最终有效报价',()=>{
 const r=R.interpret(cup,'We can\'t do $10.90 with free shipping, but $10.50 with buyer pickup works.');
 assert.equal(r.intent,'offer');assert.deepEqual(r.terms,t(1050,false,true));
 const z=R.interpret(cup,'不是11美元，改为10.80含礼盒包运');
 assert.equal(z.intent,'offer');assert.deepEqual(z.terms,t(1080));
});
test('题设外条件一律拦截，不默默接受',()=>{
 const fs1=R.interpret(cup,'运费一人一半，单价10.5美元含礼盒');
 assert.equal(fs1.intent,'outOfScope');assert.equal(fs1.outOfScope,'freight_split');
 const fs2=R.interpret(cup,'单价10.5美元，礼盒我们做，运费各承担一半');
 assert.equal(fs2.intent,'outOfScope');assert.equal(fs2.outOfScope,'freight_split');
 const p1=R.interpret(cup,'10.90美元包运，付款方式见提单后60天');
 assert.equal(p1.intent,'outOfScope');assert.equal(p1.outOfScope,'payment');
 const fx=R.interpret(cup,'汇率按7.2，单价10.90包运');
 assert.equal(fx.intent,'outOfScope');assert.equal(fx.outOfScope,'fx');
 const dc=R.interpret(cup,'10.90包运，再给5%折扣');
 assert.equal(dc.intent,'outOfScope');assert.equal(dc.outOfScope,'discount');
 const en=R.interpret(cup,'Can we split the shipping 50/50 at $10.50 with boxes?');
 assert.equal(en.intent,'outOfScope');assert.equal(en.outOfScope,'freight_split');
});
test('停止语与低置信回复需要确认',()=>{
 for(const s of ['那算了，不做了','不接受这个价格','不谈了','No deal','walk away']){
  assert.equal(R.interpret(cup,s).intent,'stop',s);
 }
 const low=R.interpret(cup,'10.90');
 assert.equal(low.intent,'offer');assert.equal(low.needsConfirm,true);assert.equal(low.confidence,'low');
 const unknown=R.interpret(cup,'嗯……让我再考虑一下');
 assert.equal(unknown.intent,'chat');assert.equal(unknown.needsConfirm,true);
 const empty=R.interpret(cup,'   ');
 assert.equal(empty.intent,'chat');assert.equal(empty.needsConfirm,true);
 const plain=R.interpret(cup,'谢谢');
 assert.equal(plain.intent,'chat');assert.equal(plain.needsConfirm,false);
});
test('帆布袋案例的中文与英文条款识别',()=>{
 assert.deepEqual(R.interpret(bag,'每只 6.40 美元含加印标志，按原来的 21 天交付。').terms,t(640,false,true));
 assert.deepEqual(R.interpret(bag,'那就每只10.5美元，21天常规，含加印。').terms,t(1050,false,true));
 assert.deepEqual(R.interpret(bag,'10.90 with logo and 7-day delivery').terms,t(1090,true,true));
 assert.deepEqual(R.interpret(bag,'6.90 with logo print, standard 21 days').terms,t(690,false,true));
});
test('寒暄与请求确认不误判为报价；整单接受为高置信报价',()=>{
 for(const s of ['谢谢，请尽快确认。','好的，谢谢。','请确认。','收到，明白了。','Thanks, please confirm the terms.']){
  const r=R.interpret(cup,s);assert.equal(r.intent,'chat',s);assert.equal(r.needsConfirm,false,s);
 }
 for(const s of ['照单全收','接受原条件','确认成交','好的，接受原条件']){
  const r=R.interpret(cup,s);assert.equal(r.intent,'offer',s);assert.equal(r.needsConfirm,false,s);assert.deepEqual(r.terms,t(1000),s);
 }
 const agree=R.interpret(cup,'我同意');
 assert.equal(agree.intent,'offer');assert.equal(agree.needsConfirm,true);
 const nos=R.interpret(cup,'We can\'t cover shipping; $10.50 with buyer pickup.');
 assert.equal(nos.intent,'offer');assert.deepEqual(nos.terms,t(1050,false));
});
test('每一美分的预算判断都可复现',()=>{
 for(const c of [cup,bag])for(const fee of [false,true])for(let p=1;p<=1500;p++){
  const offer=t(p,fee),lim=limits[c.id];
  assert.equal(judge(c,offer).kind,(c.qty*p+(fee?0:lim.pickup)<=lim.budget)?'ok':'over');
  assert.equal(net(c,offer),c.qty*(p-c.base-c.extra)-(fee?c.fee:0));
 }
});
const fake=(r,status=200)=>async(url,options)=>{
 assert.equal(url,'https://api.deepseek.com/chat/completions');
 assert.equal(options.redirect,'error');
 const body=JSON.parse(options.body);
 assert.equal(body.response_format.type,'json_object');assert.equal(body.thinking.type,'disabled');assert.equal(body.stream,false);
 assert.equal(body.messages[0].role,'system');assert.equal(body.messages[1].role,'user');
 assert.ok(!options.body.includes('sample-test-token'));
 return {ok:status===200,status,json:async()=>({choices:[{message:{content:typeof r==='string'?r:JSON.stringify(r)}}]})};
};
test('模拟 DeepSeek 提取单价与条款，成交仍由规则决定',async()=>{
 const res=await ai.scan('sample-test-token',cup,'提价至10.91包运费',t(1000),[],fake({intent:'offer',unitCents:1091,add:true,fee:true,outOfScope:'none',confidence:0.95,note:''}));
 assert.equal(res.via,'DeepSeek');assert.equal(judge(cup,res.terms).kind,'over');
 assert.equal(res.needsConfirm,false);
 const out=await ai.voice('sample-test-token',cup,'test',R.reply(cup,'ok',t(1000)),'ok',[],fake({zh:'谢谢你的方案。',en:'Thanks!'}));
 assert.equal(out.en,'Thanks!');
});
test('DeepSeek 读单：缺省字段沿用、题设外拦截、低置信确认',async()=>{
 const leak=await ai.scan('k',cup,'运费一人一半，10.5含礼盒',t(1000),[],fake({intent:'offer',unitCents:1050,add:true,fee:true,outOfScope:'freight_split',confidence:0.9}));
 assert.equal(leak.intent,'outOfScope');assert.equal(leak.outOfScope,'freight_split');assert.equal(leak.via,'规则');
 // Even if the model labels it offer, an outOfScope code wins.
 const sneaky=await ai.scan('k',cup,'按当天换算比例，10.90包运',t(1000),[],fake({intent:'offer',unitCents:1090,add:true,fee:true,outOfScope:'fx',confidence:0.99}));
 assert.equal(sneaky.intent,'outOfScope');assert.equal(sneaky.outOfScope,'fx');
 const low=await ai.scan('k',cup,'10.85吧',t(1000),[],fake({intent:'offer',unitCents:1085,confidence:0.4,note:'只听到单价'}));
 assert.equal(low.needsConfirm,true);assert.equal(low.confidence,'low');assert.equal(low.terms.add,true);assert.equal(low.terms.fee,true);
 const ask=await ai.scan('k',cup,'你们有货代吗？',t(1000),[],fake({intent:'ask',unitCents:null,add:null,fee:null,outOfScope:'none',confidence:0.9}));
 assert.equal(ask.intent,'ask');assert.deepEqual(ask.terms,t(1000));
 const oldFormat=await ai.scan('k',cup,'提价至10.95包运',t(1000),[],fake({intent:'offer',unitCents:1095,add:true,fee:true}));
 assert.equal(oldFormat.intent,'offer');assert.equal(oldFormat.confidence,'high');
});
test('空输出、异常 JSON、非法条款、模型擅自报数及无效密钥均可识别',async()=>{
 for(const s of ['','wrong','{}',{intent:'offer',unitCents:-5,add:true,fee:true},{intent:'offer',unitCents:'10.90',add:true,fee:true}]){
  await assert.rejects(()=>ai.scan('sample-test-token',cup,'test',t(1000),[],fake(s)));
 }
 const partial=await ai.scan('sample-test-token',cup,'test',t(1000),[],fake({intent:'offer',unitCents:1090,add:null,fee:true,outOfScope:'none',confidence:0.9}));
 assert.equal(partial.intent,'offer');assert.deepEqual(partial.terms,t(1090));assert.equal(partial.needsConfirm,false);
 await assert.rejects(()=>ai.scan('sample-test-token',cup,'test',t(1000),[],fake({intent:'bogus',unitCents:1090,add:true,fee:true,outOfScope:'none',confidence:0.9})),/模型未识别完整条款/);
 await assert.rejects(()=>ai.invoke('sample-test-token','test',{},fake('',401)),/密钥无效/);
 await assert.rejects(()=>ai.invoke('sample-test-token','test',{},fake('',402)),/账户余额不足/);
 await assert.rejects(()=>ai.voice('sample-test-token',cup,'test',R.reply(cup,'ok',t(1000)),'ok',[],fake({zh:'我接受50元',en:'yes'})));
});

/* ---------- HTTP server tests ---------- */
async function listen(handler){const s=http.createServer(handler);await new Promise(r=>s.listen(0,'127.0.0.1',r));return {s,port:s.address().port,base:'http://127.0.0.1:'+s.address().port}}
async function call(base,method,url,{origin,headers={},body}={}){
 const res=await fetch(base+url,{method,headers:{...(body?{'Content-Type':'application/json'}:{}),...(origin?{Origin:origin}:{}),...headers},body:body?JSON.stringify(body):undefined});
 const text=await res.text();let json=null;try{json=JSON.parse(text)}catch{}
 return {status:res.status,headers:res.headers,text,json};
}
test('本机服务：页面不含私有参数，同源校验，规则模式与状态',async()=>{
 const {createHandler}=require('./server');
 const {s,base}=await listen(createHandler(fetch,{publicMode:false,key:''}));
 try{
  const page=await call(base,'GET','/');
  assert.equal(page.status,200);assert.ok(page.text.includes('const LOCAL_LIMITS=null;'));assert.ok(!page.text.includes('"budget":1090000'));
  assert.ok(page.headers.get('content-security-policy').includes("default-src 'none'"));
  assert.equal(page.headers.get('x-frame-options'),'DENY');
  const status=await call(base,'GET','/api/status');assert.deepEqual(status.json,{enabled:false,model:ai.model,mode:'local',public:false});
  const noOrigin=await call(base,'POST','/api/scan',{body:{id:'cup',t:t(1000),text:'10.90包运'}});assert.equal(noOrigin.status,403);
  const badOrigin=await call(base,'POST','/api/scan',{origin:'https://evil.example',body:{id:'cup',t:t(1000),text:'10.90包运'}});assert.equal(badOrigin.status,403);
  const scan=await call(base,'POST','/api/scan',{origin:base,body:{id:'cup',t:t(1000),text:'10.90含礼盒包运可以吗？'}});
  assert.equal(scan.status,200);assert.equal(scan.json.intent,'offer');assert.equal(scan.json.terms.p,1090);assert.equal(scan.json.fallback,undefined);
  const resp=await call(base,'POST','/api/respond',{origin:base,body:{id:'cup',t:t(1090),intent:'offer',text:'10.90含礼盒包运',history:[]}});
  assert.equal(resp.status,200);assert.equal(resp.json.kind,'ok');assert.equal(resp.json.spend,1090000);assert.ok(resp.json.en.includes('$10.90'));
  const bad=await call(base,'POST','/api/respond',{origin:base,body:{id:'cup',t:{p:0,add:true,fee:true},intent:'offer',text:'x',history:[]}});assert.equal(bad.status,400);
 }finally{s.close()}
});
test('本机服务：填写 Key 后启用 DeepSeek，断开后恢复规则，失败自动兜底',async()=>{
 const {createHandler}=require('./server');
 let calls=0,shouldFail=false;
 const transport=async(url,options)=>{
  calls++;
  const body=JSON.parse(options.body),sys=String(body.messages[0].content);
  if(shouldFail)throw Error('network down');
  const probe=JSON.parse(body.messages[1].content).test==='hello';
  const reply=probe?{ok:true}:sys.includes('进口采购员')?{zh:'谢谢你的方案。',en:'Thanks for the proposal.'}:{intent:'offer',unitCents:1088,add:true,fee:true,outOfScope:'none',confidence:0.95,note:''};
  return (await fake(reply)(url,options));
 };
 const {s,base}=await listen(createHandler(transport,{publicMode:false,key:''}));
 try{
  const setup=await call(base,'POST','/api/setup',{origin:base,body:{key:'sk-test_1234567890'}});
  assert.equal(setup.status,200);assert.equal(setup.json.enabled,true);
  let st=await call(base,'GET','/api/status');assert.equal(st.json.enabled,true);
  const scan=await call(base,'POST','/api/scan',{origin:base,body:{id:'cup',t:t(1000),text:'10.88含礼盒包运',history:[]}});
  assert.equal(scan.json.via,'DeepSeek');assert.equal(scan.json.terms.p,1088);
  const resp=await call(base,'POST','/api/respond',{origin:base,body:{id:'cup',t:t(1088),intent:'offer',text:'10.88含礼盒包运',history:[]}});
  assert.equal(resp.json.via,'DeepSeek');assert.equal(resp.json.kind,'ok');assert.equal(resp.json.intro.en,'Thanks for the proposal.');
  shouldFail=true;
  const fallback=await call(base,'POST','/api/scan',{origin:base,body:{id:'cup',t:t(1000),text:'10.90含礼盒包运',history:[]}});
  assert.equal(fallback.status,200);assert.equal(fallback.json.fallback,true);assert.equal(fallback.json.fallbackReason,'model');assert.equal(fallback.json.intent,'offer');
  const off=await call(base,'POST','/api/off',{origin:base,body:{}});assert.equal(off.json.enabled,false);
  st=await call(base,'GET','/api/status');assert.equal(st.json.enabled,false);
  const bad=await call(base,'POST','/api/setup',{origin:base,body:{key:'bad key'}});assert.equal(bad.status,400);
 }finally{s.close()}
});
test('线上云模式：隐藏密钥设置入口、校验来源、限流与总预算、失败回退规则',async()=>{
 const {createHandler}=require('./server');
 let calls=0;
 const transport=async(url,options)=>{
  calls++;const body=JSON.parse(options.body);
  if(body.messages[0].content.includes('进口采购员'))return (await fake({zh:'谢谢你的方案。',en:'Thanks for the proposal.'})(url,options));
  return (await fake({intent:'offer',unitCents:1088,add:true,fee:true,outOfScope:'none',confidence:0.95,note:''})(url,options));
 };
 const {s,base}=await listen(createHandler(transport,{publicMode:true,key:'sk-cloud-secret-x',allowedOrigins:['https://tr.example'],rateLimit:2,maxCalls:3,windowMs:60000}));
 const origin='https://tr.example';
 try{
  const page=await call(base,'GET','/');assert.equal(page.status,200);assert.ok(!page.text.includes('sk-cloud-secret-x'));assert.ok(page.text.includes('const LOCAL_LIMITS=null;'));
  const st=await call(base,'GET','/api/status');assert.deepEqual(st.json,{enabled:true,model:ai.model,mode:'cloud',public:true});
  const setup=await call(base,'POST','/api/setup',{origin,body:{key:'sk-attacker-12345'}});assert.equal(setup.status,403);assert.ok(setup.json.error.includes('不接受浏览器提交密钥'));
  const off=await call(base,'POST','/api/off',{origin,body:{}});assert.equal(off.status,403);
  const noOrigin=await call(base,'POST','/api/scan',{body:{id:'cup',t:t(1000),text:'10.88含礼盒包运'}});assert.equal(noOrigin.status,403);
  const evil=await call(base,'POST','/api/scan',{origin:'https://evil.example',body:{id:'cup',t:t(1000),text:'10.88含礼盒包运'}});assert.equal(evil.status,403);
  const ok1=await call(base,'POST','/api/scan',{origin,body:{id:'cup',t:t(1000),text:'10.88含礼盒包运',history:[]}});assert.equal(ok1.status,200);assert.equal(ok1.json.via,'DeepSeek');assert.equal(ok1.json.terms.p,1088);
  const ok2=await call(base,'POST','/api/respond',{origin,body:{id:'cup',t:t(1088),intent:'offer',text:'10.88含礼盒包运',history:[]}});assert.equal(ok2.json.via,'DeepSeek');assert.equal(ok2.json.kind,'ok');
  const limited=await call(base,'POST','/api/scan',{origin,body:{id:'cup',t:t(1000),text:'10.90含礼盒包运',history:[]}});
  assert.equal(limited.status,200);assert.equal(limited.json.fallback,true);assert.equal(limited.json.fallbackReason,'limit');assert.equal(limited.json.intent,'offer');assert.equal(limited.json.terms.p,1090);
  const before=calls;
  const limited2=await call(base,'POST','/api/respond',{origin,body:{id:'cup',t:t(1090),intent:'offer',text:'10.90含礼盒包运',history:[]}});
  assert.equal(limited2.json.kind,'ok');assert.equal(limited2.json.fallback,true);assert.equal(limited2.json.via,'规则');assert.equal(calls,before);
 }finally{s.close()}
});
test('云模式未配置密钥时规则可用，发起人 IP 速率隔离',async()=>{
 const {createHandler}=require('./server');
 const {s,base}=await listen(createHandler(fetch,{publicMode:true,key:'',allowedOrigins:['https://tr.example'],rateLimit:1,maxCalls:10}));
 const origin='https://tr.example',hdrs={'x-forwarded-for':'203.0.113.8'};
 try{
  const st=await call(base,'GET','/api/status');assert.equal(st.json.enabled,false);assert.equal(st.json.mode,'cloud');
  const r=await call(base,'POST','/api/respond',{origin,headers:hdrs,body:{id:'bag',t:t(640),intent:'offer',text:'6.4含加印7天',history:[]}});
  assert.equal(r.status,200);assert.equal(r.json.kind,'ok');assert.equal(r.json.via,'规则');
  const scan=await call(base,'POST','/api/scan',{origin,headers:hdrs,body:{id:'bag',t:t(640),text:'6.90含加印21天',history:[]}});assert.equal(scan.json.intent,'offer');assert.equal(scan.json.terms.p,690);
 }finally{s.close()}
});

test('Serverless 预解析的 req.body 同样可用（Vercel 兼容）',async()=>{
 const {createHandler}=require('./server');
 const handler=createHandler(async()=>{throw Error('offline')},{publicMode:true,key:'',allowedOrigins:['https://tr.example']});
 const call=body=>new Promise((resolve,reject)=>{
  const req={method:'POST',url:'/api/scan',body,headers:{origin:'https://tr.example','x-forwarded-host':'tr.example','content-type':'application/json'}};
  let code=200,raw='';
  const res={writeHead(c){code=c},end(s){raw+=s||'';resolve({status:code,json:JSON.parse(raw||'{}')})}};
  handler(req,res).catch(reject);
 });
 const ok=await call({id:'cup',t:t(1000),text:'10.90含礼盒包运',history:[]});
 assert.equal(ok.status,200);assert.equal(ok.json.intent,'offer');assert.equal(ok.json.terms.p,1090);
 const buf=await call(Buffer.from(JSON.stringify({id:'bag',t:t(640),text:'6.90含加印21天',history:[]})));
 assert.equal(buf.status,200);assert.equal(buf.json.intent,'offer');assert.equal(buf.json.terms.p,690);
});
/* ---------- page / assets ---------- */
test('本机版 HTML 不包含买家私有参数，离线包与源码一致',()=>{
 const page=require('./src/page');
 assert.ok(page(false).includes('const LOCAL_LIMITS=null;'));
 assert.ok(!page(false).includes('"budget":1090000'));
 assert.ok(!page(false).includes('"budget":1380000'));
 assert.equal(read('重谈一单.html'),page(true));
});
test('GitHub Pages 首页与离线演示版一致，使用本地规则',()=>{
 const html=read('docs/index.html');
 assert.equal(html,require('./src/page')(true));
 assert.ok(!html.includes('const LOCAL_LIMITS=null;'));
 assert.ok(html.includes('"budget":1090000'));
});
test('页面具备 SEO/分享元信息与可访问性骨架，客户端脚本可编译',()=>{
 const html=read('docs/index.html');
 for(const s of ['<meta name="description"','property="og:title"','property="og:description"','name="theme-color"','<dialog id="modal" aria-labelledby="mtitle">','<noscript>'])assert.ok(html.includes(s),s);
 assert.doesNotThrow(()=>new Function(read('src/app.js')));
 assert.doesNotThrow(()=>new Function(read('server.js')));
 assert.doesNotThrow(()=>new Function(read('src/deepseek.js')));
 assert.ok(html.includes('createBuyerClient')&&html.includes('CLOUD_ORIGIN'));
 const cfg=JSON.parse(read('vercel.json'));
 assert.equal(cfg.outputDirectory,'docs');
 assert.equal(cfg.functions['api/trade.js'].maxDuration,30);
 assert.equal(typeof require('./api/trade'),'function');
});
