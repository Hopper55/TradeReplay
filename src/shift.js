'use strict';
// A timeline is append-only. Branches inherit only events before the chosen instant.
function createShift(Trade,c){
 const pack=80000, change=110000;
 const newRun=(events=[],from=null)=>({events,from,draft:'',started:!!events.length,pending:null,accepted:null});
 const start=()=>({stage:'mail',run:newRun(),lines:[],test:{attempts:[],level:0,fields:{}}});
 const facts=events=>{
  const types=new Set(events.map(e=>e.type)), offers=events.filter(e=>e.type==='offer');
  return {box:types.has('box'),pickup:types.has('terms')||types.has('pickup')||types.has('cost'),cost:types.has('cost'),future:types.has('future'),
   help:events.reduce((m,e)=>Math.max(m,e.help||0),0),offers:offers.length,last:offers.at(-1)};
 };
 function parse(text,events){
  const s=text.trim().normalize('NFKC').toLowerCase();
  const prev=facts(events).last?.t||Trade.start(c);
  const trade=Trade.interpret(c,s,prev);
  const question=/[?？]|吗|吧|是不是|可否|能不能|谁|不可以|有没有|请问|能否|多少|是否|怎么|如何|有没|哪|想了解|麻烦|what|is it|are you|pick them up|could|can |how |do you|would |is there|please/.test(s);
  const unit=/(?:每[个只件]|单价|报价|per unit|each|our (?:offer|price))\s*(?:为|是|按|usd|\$)?\s*\d|\d(?:\.\d+)?\s*(?:美元|元|usd|\$)?\s*(?:每只|per unit|each|包运|含礼盒|自提)|\$\d+(?:\.\d+)?\s*(?:with|including)/.test(s);
  const freight=/承运|发货|取货|货代|运费|自提|货运|物流|运输|提货|收货|运送|上门|配送|快递|freight|forwarder|ship|carrier|pick.{0,12}up|collect|deliver|transport/.test(s);
  const cost=/多少|几[块美]|怎么算|多少美金|价格|费用|收费|成本|多少钱|报价|多贵|费用|运价|开销|cost|rate|how much|price|charge|(\d+.{0,3}(美元|元|usd))/.test(s);
  const future=/下季|下个季|追加|复购|再订|加单|追单|后续|长期|下批|5,?000|future|repeat|next quarter|again|reorder/.test(s);
  if(!unit&&question&&/风险|运输责任|交接|in transit|who bears/.test(s))return {type:'terms'};
  if(!unit&&question&&/预算|最多能批|budget/.test(s))return {type:'budget'};
  if(!unit&&(question||/货代|物流|运费|自提|提货|freight|transport|pick.?up/.test(s)&&cost&&!/\d/.test(s))&&trade.intent!=='outOfScope'&&!/原价|同意|成交|我们报价|we offer/.test(s)){
   if(future&&!freight)return {type:'future'};
   if(!freight&&facts(events).pickup&&/多少|收费|费用|how much/.test(s)&&!/礼盒|包装|预算|上限|单价|budget/.test(s))return {type:'cost'};
   if(freight){
    if(/商量|能降|便宜|少点|让步|降低|negotiate/.test(s)&&!cost)return {type:'clarify'};
    return {type:cost?'cost':'pickup'};
   }
   if(/礼盒|包装|gift|box|pack/.test(s))return {type:'gift'};
  }
  if(trade.blocked||trade.outOfScope||trade.intent==='outOfScope')return {type:'blocked',warn:trade.warn};
  if(trade.intent==='stop')return {type:'stop'};
  if(trade.intent==='offer')return {type:'offer',t:trade.terms};
  if(future)return {type:'future'};
  if(freight)return {type:cost?'cost':'pickup'};
  return {type:'other'};
 }
 const responses={
  pickup:'我们有合作的货代，能安排到厂提货。礼盒请照旧保留。',
  cost:'我们的货代可以到厂提货，整单运到西雅图要 $800。请保留定制礼盒。',
  future:'要看首发销量。这次只确认 1,000 只，下季度暂时不能签单。',
  clarify:'您想了解我们的提货安排，还是想重新报一个包运价？',
  gift:'礼盒是首发活动的一部分，请务必保留。',
  other:'请告诉我您想核实哪项条件，或提供单价和运输安排。'
 };
 function voice(kind,t,n,spend){
  const cold=n===2?'请尽快敲定。':n>=3?'这是最后一次议价。':'';
  if(kind!=='ok'){
   const note=kind==='missing'?'宣传照都拍完了，礼盒真的不能拿掉。':n===1?'我把运费也算进去了。这个总额我批不了。能不能再想个办法？':'还是超了。';
   return n===3?note+'今天先谈到这里。':cold+note;
  }
  if(!t.fee&&spend===B.spend)return cold+'好吧，刚好用完我能批的额度。先走这批，下季度的事得重新评估。';
  if(!t.fee&&spend<B.spend)return cold+'这样总额就少了。车我来叫，你把工厂地址发给我吧。先签这一千只。';
  return cold+'好，你们送到仓库。礼盒别漏了，我把这一千只的单子发你签字。';
 }
 function quote(run,suggestion,result,intro=''){
  const n=facts(run.events).offers+1;
  if(n>3)throw Error('本轮议价已经结束。');
  const {t,text,estimate,trial}=suggestion;
  const spend=t.p*c.qty+(t.fee?0:pack);
  const previous=facts(run.events).last;
  let words=voice(result.kind,t,n,spend);
  if(previous?.kind==='ok'&&result.kind==='ok'&&previous.t.p===t.p&&previous.t.fee===t.fee){
   words='这就是刚刚那一版呀。要是条件不改，直接签字就行。';
  }else if(previous?.kind==='ok'&&result.kind==='over'){
   words=n===3?'改到这个价我没法报了。今天到这儿吧。':'刚才那份我都准备签了。这一版超出我能批的范围了。';
  }
  const event={type:'offer',text,t:{...t},estimate,trial,kind:result.kind,reply:(n===1?intro:'')+words};
  run.events.push(event);run.pending=null;run.draft='';
  run.accepted=result.kind==='ok'?{t:{...t},spend,text}:null;
  return event;
 }
 function settle(g,deal,time){
  const r=g.run,a=deal?r.accepted:null;
  if(g.stage!=='mail'||(deal&&!a))throw Error('需要客户接受后才能成交。');
  const factsAtSale=facts(r.events);
  const bill=a?Trade.calc(c,a.t):null;
  const line={choice:r.choice||null,events:r.events.slice(),from:r.from,deal:a,bill,time,reason:'',explain:null};
  line.points={
   profit:a?Math.min(30,Math.max(0,Math.round(bill.net*30/100000))):0,
   buyer:a?Math.max(0,(a.spend<=C.spend?25:16)-3*(factsAtSale.offers-1)):0,
   evidence:(factsAtSale.box?5:0)+(factsAtSale.cost?15:0)+(factsAtSale.future?5:0),
   review:0
  };
  g.lines.push(line);g.stage='bill';return line;
 }
 function reflect(line,answer,reason){
  if(line.explain!==null)return;
  if(!['transfer','share','same'].includes(answer)||!reason.trim())throw Error('请先判断两笔账，再写一句你的理由。');
  line.explain=answer;line.reason=reason.trim().slice(0,240);
  // The quiz assesses attribution. Store the free response verbatim for the teacher.
  line.points.review=answer==='share'?20:0;
 }
 function rewind(g,index){
  const line=g.lines.at(-1);
  if(g.stage!=='power'||!line||!Number.isInteger(index)||!(index===0||line.events[index]?.type==='offer'))throw Error('请选择一个已经发生的时刻。');
  const kept=line.events.slice(0,index);
  g.run=newRun(kept,{line:g.lines.length,index});g.stage='mail';
  const prev=facts(kept).last;
  if(prev?.kind==='ok')g.run.accepted={t:prev.t,spend:prev.t.p*c.qty+(prev.t.fee?0:pack),text:prev.text};
 }
 const net=x=>x.bill?.net??0;
 const sum=line=>Object.values(line.points).reduce((a,b)=>a+b,0);
 const pair=(p,fee,pickup=pack)=>({net:Trade.calc(c,{p,add:true,fee}).net,spend:p*c.qty+(fee?0:pickup)});
 const A=pair(1000,true),B=pair(1090,true),C=pair(1000,false);
 const better=x=>x.deal&&net(x)>B.net&&x.deal.spend<B.spend;
 function examine(g,fields){
  const t=g.test;
  if(g.stage!=='test')throw Error('请先完成第一单。');
  const {price,delivery,spend,profit,copy}=Object.fromEntries(Object.entries(fields).map(([k,v])=>[k,String(v).trim().normalize('NFKC').replace(/^\$|,(?=\d{3}\b)/g,'')]));
  const p=Trade.price(price);
  const valid=x=>/^-?\d{1,9}(?:\.0{1,2})?$/.test(x);
  if(!p||!['seller','buyer'].includes(delivery)||![spend,profit,copy].every(valid))throw Error('请填齐金额和运输方式，整单金额填整数美元。');
  const proposal=pair(p,delivery==='seller',change),old=pair(1000,false,change);
  const ok=proposal.net>=c.goal&&proposal.spend<=B.spend&&proposal.net===Math.round(+profit*100)&&proposal.spend===Math.round(+spend*100)&&old.spend===Math.round(+copy*100);
  t.attempts.push({fields:{price,delivery,spend,profit,copy},ok,level:t.level});
  t.level=0;t.fields={};
  if(ok&&!t.attempts.at(-1).level)g.stage='done';
  return ok;
 }
 return {newRun,start,facts,parse,responses,quote,settle,reflect,rewind,examine,net,sum,better,A,B,C,pack,change};
}
if(typeof module!=='undefined')module.exports=createShift;
