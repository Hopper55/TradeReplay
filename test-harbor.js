'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const T=require('./src/engine'),c=require('./src/cases').cup,limits=require('./src/private').cup;
const S=require('./src/shift')(T,c),H=require('./src/shift-story')(S,T);
function story(p,fee,clues=[],estimate='能达标'){
 const g=S.start(),r=g.run;
 for(const type of clues)r.events.push({type,text:H.questions[type],reply:H.reply(type,r.events)});
 if(p){
  const t={p,fee,add:true};
  S.quote(r,{t,text:T.terms(c,t),estimate},T.judge(c,t,limits));
 }
 return S.settle(g,!!r.accepted,'fixed');
}
test('经理区分是否预料到亏损，也记得玩家有没有问过追加采购',()=>{
 const naive=story(1000,true),aware=story(1000,true,['future'],'会亏损');
 assert.notEqual(H.opening(naive).text,H.opening(aware).text);
 H.say(naive,'future');H.say(aware,'own','我希望下季度有更多订单');
 assert.notEqual(naive.talk.reply,aware.talk.reply);
 assert.match(aware.talk.reply,/亲自问过/);assert.match(naive.talk.reply,/三个月/);
});
test('自由表达针对具体顾虑回应，未知理由不编造意图',()=>{
 for(const [s,key] of [['怕客户走了','fear'],['我没算运费','math'],['想留住这位客户','buyer'],['清关谁管','risk'],['我没有头绪','own']]){
  const x=story(1000,true);
  H.say(x,'own',s);
  assert.equal(x.motive,key);assert.equal(x.reason,s);
  const copy=JSON.stringify(x);H.say(x,'future');assert.equal(JSON.stringify(x),copy);
 }
});
test('未成交与五类结算各有分支，所有排练均可回溯，只带回问题',()=>{
 const outcomes=new Set();
 for(const [p,fee] of [[0,true],[1000,true],[1050,true],[1090,true],[1000,false],[1010,false]]){
  for(const list of [[],['pickup','future','cost']]){
   const x=story(p,fee,list);
   outcomes.add(H.outcome(x));
   for(const answer of H.opening(x).options){
    const line=structuredClone(x);H.say(line,answer);assert.ok(line.talk.reply);
    for(const plan of H.options(line)){
     const current=structuredClone(line),g=S.start();
     H.plan(current,plan);assert.ok(current.talk.replyToPlan);
     assert.ok(H.questions[H.echo(current)]);
     const original=JSON.stringify(current);
     g.lines=[current];g.stage='power';S.rewind(g,0);
     assert.equal(g.run.events.length,0);
     assert.equal(JSON.stringify(g.lines[0]),original);
    }
   }
  }
 }
 assert.equal(outcomes.size,6);
});
test('猜到自提和问清后自提会收到不同追问',()=>{
 assert.notEqual(H.opening(story(1000,false)).text,H.opening(story(1000,false,['cost'])).text);
 const x=story(1000,false);
 H.say(x,'own','货代便宜');assert.match(x.talk.reply,/没见到/);
});
test('客户记住前一封报价，不在议价中说出上限',()=>{
 const r=S.newRun();
 for(const p of [1000,1000,1091]){
  const t={p,fee:true,add:true};
  S.quote(r,{t,text:T.terms(c,t)},T.judge(c,t,limits));
 }
 assert.match(r.events[1].reply,/刚刚那一版/);
 assert.match(r.events[2].reply,/到这儿/);
 assert.doesNotMatch(H.reply('budget',[]),/10,?900/);
 assert.equal(S.parse('运输风险由谁负责？',[]).type,'terms');
 assert.equal(S.parse('你们预算是多少？',[]).type,'budget');
});
