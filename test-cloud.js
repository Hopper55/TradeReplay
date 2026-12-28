'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {createGateway}=require('./src/gateway'),{quotaStore}=require('./src/quota'),client=require('./src/cloud');
const Trade=require('./src/engine'),{cup}=require('./src/cases');
const ai=require('./src/deepseek');
const env={TR_ACCESS_CODE:'TR-example-code-123',DEEPSEEK_API_KEY:'example-test-value',VERCEL_URL:'tr-test.vercel.app'};
const origin='https://hopper55.github.io';
const packet={id:'cup',text:'礼盒我包，每只十美元，你们提货。',t:Trade.start(cup),history:[]};
const auth='Bearer '+env.TR_ACCESS_CODE;
function fixture(options={}){
 const stats={model:0,quota:0,requests:[],inputs:[]};
 const handler=createGateway({env,quota:async(ip,view)=>{
  if(!view)stats.quota++;
  return {remaining:10-stats.quota,daily:10};
 },transport:async(url,params)=>{
  stats.model++;
  const b=JSON.parse(params.body);stats.inputs.push(b);
  assert.equal(url,'https://api.deepseek.com/chat/completions');
  assert.equal(params.headers.Authorization,'Bearer '+env.DEEPSEEK_API_KEY);
  const answer=b.messages[0].content.includes('读单员')?
   {intent:'offer',unitCents:1000,add:true,fee:false,kind:'ok',budget:44}:
   {zh:'感谢你说明提货安排。',en:'Thanks for explaining the pickup terms.',kind:'ok',spend:99};
  return {ok:true,json:async()=>({choices:[{message:{content:JSON.stringify(answer)}}]})};
 },...options});
 async function request(body,headers={},method='POST'){
  const req={headers:{origin,authorization:auth,'content-type':'application/json',...headers},body,method};
  stats.requests.push(req);
  const h={};
  let data;
  const res={setHeader:(k,v)=>{h[k]=v},end:b=>{data=b?JSON.parse(b):null}};
  await handler(req,res);
  assert.ok(!JSON.stringify(data).includes(env.DEEPSEEK_API_KEY));
  assert.ok(!JSON.stringify(data).includes(env.TR_ACCESS_CODE));
  return {ok:res.statusCode===200,status:res.statusCode,headers:h,data,json:async()=>data};
 }
 const browser=client('https://tr-test.vercel.app/api/trade',async(url,p)=>{
  assert.equal(p.credentials,'omit');assert.equal(p.redirect,'error');
  return request(JSON.parse(p.body),{authorization:p.headers.Authorization});
 });
 return {request,browser,stats};
}
test('云端只接受指定来源和已授权的 JSON，预检不计费',async()=>{
 const {request,stats}=fixture();
 const opt=await request(null,{authorization:''},'OPTIONS');
 assert.equal(opt.status,204);assert.equal(opt.headers['Access-Control-Allow-Origin'],origin);
 assert.equal((await request({op:'connect'},{origin:'https://tr-test.vercel.app'})).status,200);
 for(const bad of ['null',undefined,origin+'.invalid','https://other.github.io']){
  const r=await request({op:'connect'},{origin:bad});assert.equal(r.status,403);
  assert.equal(r.headers['Access-Control-Allow-Origin'],undefined);
 }
 assert.equal((await request(null,{},'GET')).status,405);
 assert.equal((await request({},{'content-type':'text/plain'})).status,415);
 assert.equal((await request({},{authorization:'Bearer wrong'})).status,401);
 assert.equal((await request(null,{'content-length':'12999'})).status,413);
 for(const data of ['{',null,[],{op:'setup'},{op:'off'},{op:'scan',...packet,id:'__proto__'},
  {op:'respond',...packet,intent:'ok'},{op:'respond',...packet,intent:'offer',t:{...packet.t,p:-1}},
  {op:'scan',...packet,history:['a'.repeat(301)]},{op:'scan',...packet,text:' '.repeat(3)}]){
  assert.equal((await request(data)).status,400);
 }
 assert.equal(stats.model,0);assert.equal(stats.quota,0);
});
test('体验码不进对话，最近两轮送模型，报价由人核对，超预算不能靠回复成交',async()=>{
 const {browser,stats}=fixture();
 await assert.rejects(()=>browser.connect('sample-secret-only-for-local'),/体验码/);
 assert.equal(stats.requests.length,0);
 await browser.connect(env.TR_ACCESS_CODE);
 assert.equal(stats.model,0);assert.equal(browser.usage.remaining,10);
 const r=await browser.call('scan',{...packet,history:['A','B','C','D','E','F'],teacherNote:'LOCAL_ONLY'});
 assert.deepEqual(r.terms,{p:1000,fee:false,add:true});
 const input=JSON.parse(stats.inputs[0].messages[1].content);
 assert.deepEqual(input.history,['C','D','E','F']);
 assert.ok(!JSON.stringify(input).includes('LOCAL_ONLY'));
 assert.ok(!JSON.stringify(input).includes(env.TR_ACCESS_CODE));
 const voice=await browser.call('respond',{...packet,t:{...packet.t,p:1091},intent:'offer',kind:'ok'});
 assert.equal(voice.kind,'over');assert.equal(voice.spend,undefined);
 assert.deepEqual(Object.keys(voice.intro).sort(),['en','zh']);
 assert.equal(browser.usage.remaining,8);assert.equal(stats.model,2);assert.equal(stats.quota,2);
 browser.disconnect();assert.equal(browser.usage,null);
 await assert.rejects(()=>browser.call('scan',packet),/先开启/);
});
test('密钥、额度存储或配额异常时拒绝模型调用，限流返回 429',async()=>{
 for(const [options,status] of [
  [{env:{...env,DEEPSEEK_API_KEY:''}},503],[{env:{...env,TR_ACCESS_CODE:''}},503],
  [{quota:null},503],[{quota:async()=>{throw Error('database unavailable')}},503],
  [{quota:async()=>({reason:'day',daily:1,remaining:0})},429],
  [{quota:async()=>({reason:'minute',daily:2,remaining:1})},429]
 ]){
  const {request,stats}=fixture(options);
  assert.equal((await request({...packet,op:'scan'})).status,status);
  assert.equal(stats.model,0);
 }
});
test('模型故障不向访客透露服务端错误，失败也计入预留额度',async()=>{
 const {request,stats}=fixture({transport:async()=>{throw Error(env.DEEPSEEK_API_KEY)}});
 assert.equal((await request({op:'respond',intent:'chat',...packet})).status,502);
 assert.equal(stats.quota,1);
});
test('买家开场白不复述数字，报价识别仍能读取完整的价格',async()=>{
 const {browser,stats}=fixture();
 await browser.connect(env.TR_ACCESS_CODE);
 const offer={...packet,text:'每只10.90美元，含定制礼盒，运费由我们卖方承担。',history:['USD $10.00, 1,000 units','每只１０美元']};
 await browser.call('scan',offer);
 await browser.call('respond',{...offer,intent:'offer',t:{p:1090,add:true,fee:true}});
 assert.equal(JSON.parse(stats.inputs[0].messages[1].content).latest,offer.text);
 const context=stats.inputs[1].messages[1].content;
 assert.doesNotMatch(context,/[\p{Number}\p{Sc}]/u);
 assert.match(context,/定制礼盒/);
 assert.match(context,/卖方承担/);
});
test('买家措辞不合格时只回退本轮，保留真实判断和额度，下轮可直接使用 AI',async()=>{
 const answers=['', 'invalid', 'null', '{"en":"We accept the deal","zh":"成交"}','{"zh":"礼盒很重要。","en":"Packaging matters."}'];
 const {browser,stats}=fixture({transport:async()=>({ok:true,json:async()=>({choices:[{message:{content:answers.shift()}}]})})});
 await browser.connect(env.TR_ACCESS_CODE);
 const offer={...packet,intent:'offer',t:{p:1091,add:true,fee:true}};
 for(let remaining=9;remaining>=6;remaining--){
  const r=await browser.call('respond',offer);
  assert.deepEqual(r,{kind:'over',via:'规则',fallback:true,fallbackReason:'output',usage:{remaining,daily:10}});
  assert.equal(browser.usage.remaining,remaining);
 }
 const r=await browser.call('respond',offer);
 assert.equal(r.kind,'over');
 assert.equal(r.via,'DeepSeek');
 assert.equal(r.intro.zh,'礼盒很重要。');
 assert.equal(stats.quota,5);
});
test('共享上限仅允许剩余次数，多个并发请求不能多调模型',async()=>{
 let balance=3;
 const {request,stats}=fixture({quota:async()=>balance?{remaining:--balance,daily:3}:{remaining:0,daily:3,reason:'day'}});
 const results=await Promise.all(Array.from({length:15},()=>request({op:'scan',...packet})));
 assert.equal(results.filter(x=>x.status===429).length,12);assert.equal(stats.model,3);
});
test('对话提问不改价，模型不得宣布成交或擅加金额',async()=>{
 const fake=value=>async()=>({ok:true,json:async()=>({choices:[{message:{content:JSON.stringify(value)}}]})});
 const r=await ai.scan('test',cup,'能走你们的货代吗？',packet.t,[],fake({intent:'ask',unitCents:1,add:false,fee:false}));
 assert.deepEqual(r.terms,packet.t);
 for(const message of [{en:'We accept your offer',zh:'成交。'},{en:'Thanks',zh:'价格为９元。'}]){
  await assert.rejects(()=>ai.voice('test',cup,'hello',Trade.reply(cup,'over',packet.t),'over',[],fake(message)));
 }
});
test('Redis 仅收匿名计数键，按北京时间跨日隔离，支持两种环境变量名',async()=>{
 const store={KV_REST_API_URL:'https://test-redis.upstash.io',KV_REST_API_TOKEN:'example-store'};
 const calls=[];
 let now=Date.parse('2026-01-01T15:59:59Z');
 const transport=async(url,p)=>{
  assert.equal(url,store.KV_REST_API_URL);assert.equal(p.headers.Authorization,'Bearer example-store');
  assert.ok(!p.body.includes('192.0.2.1'));
  calls.push(JSON.parse(p.body));return {ok:true,json:async()=>({result:[1,299]})};
 };
 const reserve=quotaStore(store,transport,()=>now);
 assert.equal((await reserve('192.0.2.1',true)).remaining,299);
 await reserve('192.0.2.1');now+=1000;await reserve('192.0.2.1');
 assert.equal(calls[0][0],'EVAL');assert.equal(calls[0][3],calls[1][3]);assert.notEqual(calls[1][3],calls[2][3]);
 assert.deepEqual(calls[0].slice(-3),['300','30','view']);
 assert.equal(calls[1].at(-1),'take');
 assert.equal(quotaStore({...store,TR_DAILY_LIMIT:'0'}),null);
 assert.equal(quotaStore({...store,KV_REST_API_URL:'https://test.upstash.io.example.org'}),null);
 const invalid=quotaStore({UPSTASH_REDIS_REST_URL:store.KV_REST_API_URL,UPSTASH_REDIS_REST_TOKEN:store.KV_REST_API_TOKEN},
  async()=>({ok:true,json:async()=>({result:'unavailable'})}));
 await assert.rejects(()=>invalid('192.0.2.1'));
});
