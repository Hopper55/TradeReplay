'use strict';
// A local script keeps the two characters' knowledge apart. Lin only sees this order.
function harborStory(S,Trade){
 const m=Trade.dollars;
 const questions={
  pickup:'你们平时怎么收货？能到工厂提吗？',
  cost:'如果让你们的货代来提，整票运费是多少？',
  future:'那 5,000 只，能跟首批一起签吗？',
  gift:'礼盒一定要定制吗？普通包装行不行？',
  terms:'工厂交接后，你们负责运输，路上的风险也由你们承担，可以吗？',
  budget:'这批你最多能批多少预算？'
 };
 function topics(r){
  const f=S.facts(r.events);
  return [!f.pickup?'pickup':!f.cost?'cost':'',!f.future?'future':'',!r.events.some(e=>e.type==='gift')?'gift':''].filter(Boolean);
 }
 function reply(type,events){
  const f=S.facts(events), seen=events.some(e=>e.type===type);
  switch(type){
   case 'pickup':return f.cost?'还是刚才那家。工厂交接，后面的路我们负责。':seen?'可以自提。你想问的是他们怎么收费吧？':'我们每周都有车去工厂。等等，我问问那边能不能捎上这批杯子。';
   case 'cost':return f.cost?'我又核了一遍，整票 $800，送到西雅图仓库。':'拿到回信了，整票 $800。到你们厂里提，之后的运费和路上的风险归我们。杯子你打算报多少？';
   case 'future':return seen?'我也想多订。但得等这批上架，看看卖得怎么样。':'这个我签不了。采购单上现在只有 1,000 只。要是卖得好，下季度我先来找你。';
   case 'gift':return seen?'盒子真的换不了，宣传照都拍完了。':'不行，橱窗里的样品已经用上这款盒子了。别的条件我们还能聊。';
   case 'clarify':return '你是想换个送货办法，还是想改杯子的单价？';
   case 'terms':return '可以。车由我们安排，从工厂接走之后的风险也归我们。装车和清关再另谈。';
   case 'budget':return '我得把运费和货款一起报给采购部。你先给个能做的方案吧。';
   default:return '我没听准。你是问包装、下季度那批，还是这次怎么运？';
  }
 }
 function buyerLine(r){
  const e=r.events.filter(e=>e.reply).at(-1);
  if(!e)return '我正要合电脑，你回得真巧。首批礼盒已经摆进我们的橱窗了。你想先确认什么？';
  return e.reply;
 }
 function outcome(x){
  if(!x.deal)return 'walk';
  if(x.bill.net<0)return 'loss';
  if(x.bill.net<80000)return 'thin';
  if(x.deal.t.fee)return 'delivered';
  if(x.deal.spend===S.B.spend)return 'edge';
  return 'shared';
 }
 const motives={
  future:'我赌她下一季真会订那五千只。',fear:'说实话，我怕一开口加钱，她就走了。',
  math:'我被十块钱绕进去了，没算全。',margin:'再多一毛就是一百美元，我想替公司留下。',
  buyer:'我想让她这次少掏一点，下次还肯找我。',route:'我对过两家的运费，换她的车更省。',
  guess:'其实我没算那么细，碰巧谈到了。',safe:'我想先守住你说的八百，别的下次再谈。',
  risk:'换成自提，后面路上的风险谁管？',refuse:'我宁可不接，也不想签一张亏钱的单。',
  lost:'我不知道还能跟她谈什么了。',price:'想试试她最多肯出多少钱。'
 };
 function opening(x){
  const f=S.facts(x.events),d=x.deal,b=x.bill,last=f.last;
  const before=S.facts(x.events.slice(0,x.events.lastIndexOf(last)));
  const say=(aside,text,options)=>({aside,text,options});
  if(!d){
   if(f.offers===3)return say('林姐看了看三封报价，把手机反扣在桌上。','她说今天先到这儿。等一下，你改了三回价，究竟想从她那儿问出什么？',['price','fear','lost']);
   if(last?.kind==='ok')return say('她点了点买家那句同意。','对方点过头了，你却没签。我倒想听听，是哪儿让你踩了刹车？',['refuse','risk','lost']);
   return say('她从抽屉里摸出两颗薄荷糖，分给你一颗。','先歇一下。是觉得接了会赔，还是不知道下一句该怎么回了？',['refuse','lost','fear']);
  }
  switch(outcome(x)){
   case 'loss':
    if(last.estimate==='会亏损'||last.trial)return say('她把红铅笔搁在亏损那一行。',`你发信前就看出来要赔吧？这 ${m(-b.net)}，你原本想拿它换什么？`,['future','fear','math']);
    return say('她刚端起咖啡，又把杯子放下了。',`等会儿。她没砍价，咱们怎么还倒贴了 ${m(-b.net)}？你点头那会儿，心里在算哪笔账？`,['math','future','fear']);
   case 'thin':return say('林姐在桌角给你腾了个位置。',`坐。还差 ${m(80000-b.net)} 才到咱俩说好的数。这差额，是算漏了，还是有意让给她的？`,['math','buyer','future']);
   case 'delivered':return say('她在结余上点了两下，笑了。',f.cost?'你知道她的车更便宜，最后还是我们送。是担心路上出问题，还是另有打算？':'八百，正好。要是她明早又打来说还能不能便宜点，你会从哪儿下手？',['safe','risk','buyer']);
   case 'edge':return say('她把客户最后那句“再评估”念了一遍。','这单咱们留了一千。她说下季度得再想想。你把那一毛加上去的时候，想过这个吗？',['margin','safe','guess']);
   default:return before.cost?say('林姐把她的咖啡往旁边挪了挪。',`有意思。你问完她车费，咱们这边留了 ${m(b.net)}，比我原先算的还多。你怎么想到问这个的？`,['route','buyer','guess']):
    say('她把眼镜往上推了推。','这次押对了。不过发信前，你知道她找车究竟要花多少吗？',['guess','buyer','risk']);
  }
 }
 function theme(text){
  const s=text.toLowerCase();
  if(/没算|没注意|漏算|忘算|算错|算漏|忘了|忽略/.test(s))return 'math';
  if(/不懂|不知道|没办法|不清楚|不明白|没招/.test(s))return 'lost';
  if(/不敢加|不敢涨|怕|丢单|紧张|吓跑/.test(s))return 'fear';
  if(/不(想|敢)?赌|不接|不做|不签|拒绝|止损|宁可/.test(s))return 'refuse';
  if(/风险|交接|破损|清关|丢货|保险|谁管/.test(s))return 'risk';
  if(/追加|下季|5000|5,000|五千|后续|下一单|以后|长期|赌|复购/.test(s))return 'future';
  if(/怕|跑了|走了|丢|拒绝我|流失|竞争对手|紧张/.test(s))return 'fear';
  if(/礼盒|包装/.test(s))return 'math';
  if(/猜|蒙|碰巧|运气|随便|乱/.test(s))return 'guess';
  if(/底价|上限|试探|试价|能出|预算/.test(s))return 'price';
  if(/关系|信任|替她|给她|让利|她省|诚意|留住/.test(s))return 'buyer';
  if(/运费|货代|自提|运价|物流|承运|车|省钱/.test(s))return 'route';
  if(/目标|八百|800|保本|底线/.test(s))return 'safe';
  if(/利润|赚钱|多赚|多留|毛利|公司|多拿|结余/.test(s))return 'margin';
  return 'own';
 }
 function response(x,id){
  const f=S.facts(x.events), paid=x.deal?.spend;
  const safe=x.deal&&x.bill.net>=80000, gap=paid?paid-S.C.spend:0;
  return {
   future:f.future?'可你亲自问过她，她说签不了。你愿意替她承担这份不确定，至少得换回一个能落笔的条件。':'我刚入行也为一个“下季度”让过价。后来那人换工作了。我等了三个月，连他的邮箱都失效了。',
   fear:'我也怕。第一单那年，我把“抱歉”写了六遍。后来我才敢问对方，除了便宜，她还想省什么麻烦。',
   math:f.box?'你查过盒子的价了。一只才六十美分，乘上一千就是六百。再加上来回的车，这笔钱就藏不住了。':'看这个样盒。一个六十美分，桌上这个不值钱。装满一千个，就是六百美元。谁第一天都容易漏。',
   margin:gap>0?`这 ${m(gap)} 留在我们这儿了，和十块自提相比，她那头也实打实多付了 ${m(gap)}。她要再问一次，你准备怎么说？`:'想替公司多留点儿，这很实在。可别只盯着单价。你看看两家车队，哪家在跑空车？',
   buyer:paid&&paid>S.C.spend?`你替她想过。可她这次要付 ${m(paid)}，比十块自提还多 ${m(gap)}。你俩看的是同一张账吗？`:'那咱们就站在她那边看。她得把货款和运费一起报批，拿到一张低价发票可不一定省钱。',
   route:f.cost?'她那辆车要八百，咱们的要一千。省下来的两百，你打算怎么跟她分？':'我翻过你俩的回信，没见到她报的运费。她有车，跟她的车更便宜，是两回事。',
   risk:'交接地点得写清楚。咱们厂里交货，她接走以后的路她管。谁装货、谁办清关，还得单谈。',
   guess:'那就把运气留给抽奖。下回车费要是变了，你打算靠什么判断？',
   safe:safe?'你记得八百，我很放心。但我给的是底线。要是换辆车能再省一点，你愿意替谁省？':'你记得那个目标。咱们再看看，到底哪笔开销把结余吃掉了？',
   refuse:'知道什么时候不签，挺难得的。要是我给你再打一次电话的机会，你想先确认什么？',
   lost:'没事。我有时候也会把没发出去的信念给同事听。咱俩排练一下，先别急着报新价。',
   price:'我也想知道。可你每动一次价，她就得重新走一次审批。试试问点她愿意直接告诉你的事。',
   own:'我不想替你猜。你把它写成一句能发给她的话，我帮你听听。'
  }[id];
 }
 const plans={
  pickup:['你们平常有车来这边吗？','她只要说有，咱们就还能往下谈。记得再问一声，整票收多少。','pickup',10],
  cost:['能帮我查一下，贵司的车跑这一趟多少钱？','这句留着。问清她那边的数，咱们才知道换车能省多少。','cost',20],
  split:['两边的车费差了两百，咱们一人省一百。','对，比起我们包运刚好达标的方案，你多留一百，她也少付一百。下次先把两张运单摆一起。','cost',20],
  future:['下季度那批，能写进今天的采购单吗？','问得好。她要是不能签，今天就先按一千只算。这封信记得留底。','future',20],
  terms:['到厂交接。提走以后，运输和风险由你们接手，行吗？','这句话值得写进订单。装车和清关怎么分，再跟她逐项确认。','terms',20],
  offload:['我不收你的运费了，车你自己找吧。','她还要掏钱找车呢。咱们这边省了，不代表她也省了。先问问她找车得花多少。','cost',0],
  wait:['先按这个价，下一单你再补给我。','她没签的那张单子，别拿来给今天补窟窿。下回直接问她能签多少。','future',0],
  defend:['这次我们多留一百，下回你们换车前我先核运费。','能说清楚多出来的一百是谁出的，就好。别许她下次一定便宜，车费会变。','cost',20]
 };
 function options(x){
  const f=S.facts(x.events);
  if(x.motive==='risk')return f.cost?['terms','split','offload']:['terms','cost','offload'];
  if(x.motive==='future')return ['future','wait',f.cost?'split':'cost'];
  if(outcome(x)==='edge'&&!f.cost)return ['cost','defend','offload'];
  if(outcome(x)==='edge')return ['defend','split','offload'];
  if(f.cost)return ['offload','split','terms'];
  if(x.motive==='price'||x.motive==='fear')return ['wait','pickup','cost'];
  return ['pickup','cost','offload'];
 }
 function say(x,choice,text){
  if(x.motive||x.explain!==null)return;
  const prompt=opening(x);
  if(choice!=='own'&&!prompt.options.includes(choice))throw Error('换个说法试试。');
  const line=choice==='own'?text.trim().slice(0,240):motives[choice];
  if(!line)throw Error('先写下你想说的话。');
  x.motive=choice==='own'?theme(line):choice;
  x.reason=line;x.talk={opening:prompt.text,reply:response(x,x.motive)};
 }
 function plan(x,id){
  if(!x.talk||x.explain!==null||!options(x).includes(id))return;
  const [line,reply,carry,points]=plans[id];
  Object.assign(x.talk,{line,replyToPlan:reply,carry});
  x.explain=id;x.points.review=points;
 }
 function echo(x){
  if(!x?.talk)return '';
  return x.talk.carry;
 }
 return {questions,topics,reply,buyerLine,opening,outcome,motives,theme,options,say,plan,plans,echo};
}
if(typeof module!=='undefined')module.exports=harborStory;
