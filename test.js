'use strict';
// node test.js  — no network, no real credentials, no installation.
const test=require('node:test'),assert=require('node:assert/strict');
require('./test-cloud');
const R=require('./src/engine'),cases=require('./src/cases'),limits=require('./src/private'),ai=require('./src/deepseek');
const {cup,bag}=cases;
const t=(p,fee=true,add=true)=>({p,fee,add});
const judge=(c,x)=>R.judge(c,x,limits[c.id]),net=(c,x)=>R.calc(c,x).net;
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
});
test('金额只认正数和至多两位小数',()=>{
 for(const v of ['0','-1','','10.901','NaN','1e3'])assert.equal(R.price(v),null);
 assert.equal(R.price('10.9'),1090);assert.equal(R.price('6.40'),640);
 assert.throws(()=>R.calc(bag,t(10.10)));assert.throws(()=>R.calc(cup,t(0)));
});
test('两套快捷回复与上下文继承',()=>{
 for(const c of [cup,bag]){
  assert.equal(R.interpret(c,c.ask).intent,'ask');
  assert.deepEqual(R.interpret(c,c.accept).terms,R.start(c));
  assert.deepEqual(R.interpret(c,c.alternative).terms,t(c.initial,false));
  assert.equal(R.interpret(c,c.accept,t(1111,false,false)).terms.fee,true);
 }
 assert.equal(R.interpret(cup,'请问你们有签约货代吗？').intent,'ask');
 assert.equal(R.interpret(cup,'能包运费吗？').intent,'ask');
 assert.equal(R.interpret(cup,'不接受').intent,'chat');
 assert.equal(R.interpret(cup,'放弃').intent,'stop');
 assert.deepEqual(R.interpret(cup,'We offer $10.90 with shipping included.').terms,t(1090));
 assert.deepEqual(R.interpret(cup,'每只 10 美元，买家承担运费，含礼盒。').terms,t(1000,false));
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
 const body=JSON.parse(options.body);
 assert.equal(body.response_format.type,'json_object');assert.equal(body.thinking.type,'disabled');
 assert.ok(!options.body.includes('sample-test-token'));
 return {ok:status===200,status,json:async()=>({choices:[{message:{content:r}}]})};
};
test('模拟 DeepSeek 提取单价与条款，成交仍由规则决定',async()=>{
 const res=await ai.scan('sample-test-token',cup,'提价至10.91包运费',t(1000),[],fake('{"intent":"offer","unitCents":1091,"add":true,"fee":true}'));
 assert.equal(res.via,'DeepSeek');assert.equal(judge(cup,res.terms).kind,'over');
 const out=await ai.voice('sample-test-token',cup,'test',R.reply(cup,'ok',t(1000)),'ok',[],fake('{"zh":"谢谢你的方案。","en":"Thanks!"}'));
 assert.equal(out.en,'Thanks!');
});
test('空输出、异常 JSON、非法条款、模型擅自报数及无效密钥均可识别',async()=>{
 for(const s of ['','wrong','{}','{"intent":"offer","unitCents":-5,"add":true,"fee":true}']){
   await assert.rejects(()=>ai.scan('sample-test-token',cup,'test',t(1000),[],fake(s)));
 }
 await assert.rejects(()=>ai.invoke('sample-test-token','test',{},fake('',401)),/密钥无效/);
 await assert.rejects(()=>ai.voice('sample-test-token',cup,'test',R.reply(cup,'ok',t(1000)),'ok',[],fake('{"zh":"我接受50元","en":"yes"}')));
});
test('本机版 HTML 不包含买家私有参数，离线包与源码一致',()=>{
 const page=require('./src/page');
 assert.ok(page(false).includes('const LOCAL_LIMITS=null;'));
 assert.ok(!page(false).includes('"budget":1090000'));
 assert.equal(require('node:fs').readFileSync(require('node:path').join(__dirname,'重谈一单.html'),'utf8'),page(true));
});
test('GitHub Pages 首页与离线演示版一致，使用本地规则',()=>{
 const html=require('node:fs').readFileSync(require('node:path').join(__dirname,'docs','index.html'),'utf8');
 assert.equal(html,require('./src/page')(true));
 assert.ok(!html.includes('const LOCAL_LIMITS=null;'));
});
