'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const Trade=require('./src/engine'),c=require('./src/cases').cup,limits=require('./src/private').cup;
const S=require('./src/shift')(Trade,c);
function ask(g,text,type){
 const e=S.parse(text,g.run.events);
 assert.equal(e.type,type,text);g.run.events.push({type,text,reply:S.responses[type]});
}
function offer(g,p,fee){
 const t={p,add:true,fee};
 return S.quote(g.run,{t,text:Trade.terms(c,t),estimate:'能达标'},Trade.judge(c,t,limits));
}
function settle(g){
 const line=S.settle(g,true,'fixed');S.reflect(line,'share','以包运为基准对照客户总支出');g.stage='power';return line;
}
test('挑战 A–E 结算与双方改进额',()=>{
 const lines=[];
 for(const [price,fee,net,spend] of [[1000,true,-100,10000],[1090,true,800,10900],[1000,false,900,10800],[1010,false,1000,10900],[1091,true,null,10910]]){
  const g=S.start(),e=offer(g,price,fee);
  if(net===null){
   assert.equal(e.kind,'over');assert.doesNotMatch(e.reply,/10,?900/);assert.throws(()=>settle(g));continue;
  }
  const x=settle(g);lines.push(x);
  assert.equal(x.bill.net,net*100);assert.equal(x.deal.spend,spend*100);
 }
 const [a,b,c,d]=lines;
 assert.equal(c.bill.net-a.bill.net,100000);assert.equal(c.deal.spend-a.deal.spend,80000);
 assert.equal(c.bill.net-b.bill.net,10000);assert.equal(b.deal.spend-c.deal.spend,10000);
 assert.ok(S.better(c)&&!S.better(d));assert.equal(d.points.profit,30);
 assert.ok(c.points.buyer>d.points.buyer&&S.sum(c)>S.sum(d));
 assert.match(c.events[0].reply,/少了/);assert.match(d.events[0].reply,/重新评估/);
});
test('追问含口语、省略句、英文、运费数字与追加采购，不自动报价',()=>{
 const g=S.start();
 for(const text of ['有货代吗','你们是不是有货代','请问你们能自提吗？','你们平时怎么收货？','can you pick them up?','Do you have a forwarder?'])ask(g,text,'pickup');
 assert.ok(!S.facts(g.run.events).cost);
 for(const text of ['要多少钱','自提费用是多少','你们自提要800美元吗？','How much for pickup?'])ask(g,text,'cost');
 for(const text of ['下次追加 5000 只能确认吗？','Can you guarantee the next quarter order?'])ask(g,text,'future');
 assert.equal(S.facts(g.run.events).offers,0);
 for(const text of ['每只10美元，买方自提','10.91包运可以吗？','10.90 含礼盒包运','每只10.10美元含礼盒，贵方自提可以吗？'])assert.equal(S.parse(text,[]).type,'offer',text);
 g.run.events.push({type:'box'});offer(g,1000,false);assert.equal(S.sum(settle(g)),97);
});
test('三次试价后停止，猜中价格不能拿核实分',()=>{
 const g=S.start();
 for(const p of [1200,1150,1100])offer(g,p,true);
 assert.match(g.run.events[2].reply,/先谈到这里/);
 assert.throws(()=>offer(g,1000,false));assert.throws(()=>settle(g));
 const h=S.start();
 offer(h,1091,true);offer(h,1090,true);
 const x=settle(h);
 assert.equal(x.points.evidence,0);assert.equal(S.sum(x),57);
});
test('回溯报价前，保留已知线索，后来的运费与提示不会提前出现，首次锁定',()=>{
 const g=S.start();ask(g,'你们有货代吗？','pickup');offer(g,1000,true);
 ask(g,'提货费用多少？','cost');g.run.events.push({type:'hint',help:1});
 const first=settle(g),copy=JSON.stringify(first);
 S.rewind(g,1);
 assert.deepEqual(g.run.events.map(e=>e.type),['pickup']);
 assert.equal(S.facts(g.run.events).help,0);assert.equal(g.run.accepted,null);
 offer(g,1000,false);settle(g);
 assert.equal(JSON.stringify(g.lines[0]),copy);assert.equal(g.lines[1].points.evidence,0);
 S.rewind(g,0);assert.deepEqual(g.run.events,[]);
});
test('变式独立核算才能盖章，提示与错误尝试不能被覆盖',()=>{
 const g=S.start();offer(g,1010,false);settle(g);g.stage='test';
 assert.ok(!S.examine(g,{copy:'11100',price:'10',delivery:'buyer',profit:'900',spend:'11100'}));
 const ans={copy:'11,100',price:'10.9',delivery:'seller',profit:'800',spend:'10,900'};
 g.test.level=2;assert.ok(S.examine(g,ans));assert.equal(g.stage,'test');
 assert.ok(S.examine(g,ans));assert.equal(g.stage,'done');
 assert.deepEqual(g.test.attempts.map(x=>[x.ok,x.level]),[[false,0],[true,2],[true,0]]);
 assert.equal(g.lines.length,1);
});
