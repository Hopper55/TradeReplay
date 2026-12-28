'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const Trade=require('./src/engine'),{cup,bag}=require('./src/cases');
const ai=require('./src/deepseek');
const read=f=>fs.readFileSync(__dirname+'/'+f,'utf8');
test('不加急与 no rush 均覆盖默认加急，保留明确交期',()=>{
 for(const text of ['每个6.4美元，含加印，不加急','USD 6.40 with logo, no rush','每个6.40美元含加印，常规21天']){
  const r=Trade.interpret(bag,text);
  assert.equal(r.intent,'offer',text);
  assert.deepEqual(r.terms,{p:640,add:true,fee:false},text);
  assert.equal(Trade.calc(bag,r.terms).net,110000);
 }
 assert.equal(Trade.interpret(bag,'每个6.4美元，含加印，不加急，改为7天交付').terms.fee,true);
 assert.equal(Trade.interpret(bag,'含加印，17天交货').blocked,true);
});
const prev={p:1030,add:true,fee:false};
for(const [name,inputs] of [
 ['三位小数',['每只10.909美元含礼盒包运费','USD 10.909 with boxes','每只１０．９０９美元']],
 ['总价',['本次1000只总价10900美元，含礼盒包运','整单金额 10,900 美元','total USD 10,900']],
 ['多个方案',['每只10美元买方自提，或每只10.9美元我们包运','USD 10 pickup or USD 10.90 with freight','每只10美元自提，每只10.90美元包运']],
 ['其他币种',['每只10欧元包运','每只￥10含礼盒']]
])test(name+'必须停下核对，离线和在线都不自动发价',async()=>{
 for(const text of inputs){
  const r=Trade.interpret(cup,text,prev);
  assert.equal(r.blocked,true,text);assert.equal(r.intent,'chat');assert.ok(r.needsConfirm&&r.warn);
  assert.deepEqual(r.terms,prev);
  const local=await ai.scan('test',cup,text,prev,[],()=>assert.fail('不应调用模型'));
  assert.equal(local.blocked,true);assert.deepEqual(local.terms,prev);
 }
});
test('简短确认沿用还盘，否定礼盒和运费不会变成包运',()=>{
 assert.deepEqual(Trade.interpret(cup,'好的',prev).terms,prev);
 assert.deepEqual(Trade.interpret(cup,'每只10美元，不含礼盒和运费').terms,{p:1000,add:false,fee:false});
 assert.equal(Trade.interpret(cup,'能10.90包运吗？').terms.p,1090);
});
test('复盘起点为卖方原始报价，区别于按买家新增要求成交',()=>{
 assert.equal(Trade.calc(cup,Trade.original(cup)).net,150000);
 assert.equal(Trade.calc(cup,Trade.start(cup)).net,-10000);
 const app=read('src/app.js');
 assert.match(app,/左列按卖方原始报价/);
 assert.doesNotMatch(app,/买家最初的条件|买家最初条件|买家询盘中的原始方案|买家最初的条款|按买家询盘条款/);
});
test('导出 19 列，买家同意后再聊天，仍按接受的条款列支出',()=>{
 const app=read('src/app.js');
 const env={Trade,CASES:{cup},db:{records:[{id:'cup',win:true,t:prev,turns:[
  {text:'还盘',intent:'offer',kind:'ok',t:prev,spend:1080000,via:'规则',fallback:true},
  {text:'收到',intent:'chat',kind:'chat',via:'规则'}]}]},csv:(_,rows)=>{env.rows=rows}};
 vm.runInNewContext(app.slice(app.indexOf('function computeAccept('),app.indexOf('const stateTerms='))+
  app.slice(app.indexOf('function exportDeals('),app.indexOf('async function collect('))+'exportDeals()',env);
 assert.equal(env.rows.length,3);
 for(const row of env.rows)assert.equal(row.length,19);
 const col=x=>env.rows[0].indexOf(x);
 assert.equal(env.rows[1][col('回退标识')],'规则兜底');
 assert.equal(env.rows[2][col('买家支出 USD')],10800);
 assert.equal(env.rows.flat().some(Number.isNaN),false);
});
test('Worker 在每分钟与北京时间零点恢复相应额度，查询不会扣次数',async()=>{
 const {reserve}=await import('./worker/quota.mjs');
 const env={TR_DAILY_LIMIT:'2',TR_MINUTE_LIMIT:'1'};
 let saved,time=Date.parse('2026-01-01T15:58:56Z');
 const store={transaction:fn=>fn({get:()=>structuredClone(saved),put:(k,v)=>{saved=v}})};
 const run=view=>reserve(store,env,'f'.repeat(24),view,()=>time);
 assert.equal((await run(true)).remaining,2);
 assert.equal(saved,undefined);
 assert.equal((await run(false)).remaining,1);
 assert.equal((await run(false)).reason,'minute');
 time+=60000;
 assert.equal((await run(false)).remaining,0);
 assert.equal((await run(true)).reason,'day');
 time+=5000;
 assert.equal((await run(true)).remaining,2);
 env.TR_DAILY_LIMIT='0';
 await assert.rejects(run(false),/quota/);
});
