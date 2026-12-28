// Shared deterministic rules. Never delegate a total or an acceptance decision to a model.
const Trade=(()=>{
const price = s=>{
 const v=String(s).trim();
 if(!/^\d{1,5}(?:\.\d{1,2})?$/.test(v))return null;
 const [a,b='']=v.split('.');return Number(a)*100+Number(b.padEnd(2,'0'))||null;
};
const check=t=>!!t&&Number.isInteger(t.p)&&t.p>=1&&t.p<=9999999&&typeof t.add==='boolean'&&typeof t.fee==='boolean';
function calc(c,t){
 if(!check(t)) throw Error('请核对单价和条款');
 const income=t.p*c.qty,base=c.base*c.qty,extra=t.add?c.extra*c.qty:0,fee=t.fee?c.fee:0;
 const cost=base+extra+fee;
 return {income,base,extra,fee,cost,net:income-cost,min:Math.ceil(cost/c.qty),target:Math.ceil((cost+c.goal)/c.qty)};
}
const start=c=>({p:c.initial,add:true,fee:true});
const original=c=>({p:c.initial,add:false,fee:false});
function judge(c,t,limits) {
 const bill=calc(c,t),other=t.fee?0:limits.pickup;
 const spend=bill.income+other;
 if(!t.add)return {kind:'missing'};
 if(spend>limits.budget)return {kind:'over'};
 return {kind:'ok',spend,other};
}
const OUT_OF_SCOPE={
 freight_split:'运费分摊（如“一人一半 / 各付一半”）',
 payment:'付款账期或结算方式（如赊账、信用证、提单后付款）',
 fx:'汇率条件',
 discount:'折扣、佣金或返点',
 other:'题设以外的其他条件'
};
const SCOPE_RULES=[
 ['freight_split',/一人一半|各(?:自)?(?:承担|支付|付|出)?一半|平摊|对半分|分摊(?:运费|运输|海运|空运|物流)?|运费.{0,6}一半|一半.{0,4}运费|split.{0,18}(?:shipping|freight|cost|it)|(?:shipping|freight).{0,14}(?:split|half|50\s*\/\s*50)|share.{0,14}(?:shipping|freight)|50\s*\/\s*50/],
 ['payment',/账期|赊账|赊销|见提单.{0,8}(?:付款|付|后)|提单后.{0,8}(?:付款|付|\d+\s*天)|(?:net|oa)\s*[- ]?\d{2,3}\b|信用证|(?:l\/c|lc)(?:\b|$)|提单日后|后\s*(?:30|60|90)\s*天付款|pay(?:ment)?.{0,18}(?:after|upon).{0,18}(?:\bbl\b|b\/l|bill of lading|delivery)|deferred payment|credit terms?/],
 ['fx',/汇率|汇兑|exchange rate|fx rate|\busd\s*\/\s*(?:cny|rmb)|美元兑人民币|人民币.{0,6}结算|按\s*7\.\d/],
 ['discount',/折扣|打折|返点|佣金|commission|kickback|rebate|discount/]
];
function outOfScope(s){
 for(const [k,re] of SCOPE_RULES)if(re.test(s))return k;
 return '';
}
const lastIndex=(s,re)=>{
 const g=new RegExp(re.source,re.flags.includes('g')?re.flags:re.flags+'g'),keep=g.flags.replace('g','');
 let m,at=-1,last=null;while((m=g.exec(s))){at=m.index;last=m;if(m[0].length===0)g.lastIndex++}
 return at<0?null:{index:at,end:at+last[0].length,text:last[0]};
};
// Pick the price that belongs to the operative clause. Contrast clauses ("not X, but Y") win.
function pickPrice(s,max){
 let body=s,contrast=/(?:,|，|;|；)?\s*(?:\bbut\b|\bhowever\b|\binstead\b|不过|但是|但|而是)(?=\s|[\u4e00-\u9fff]|[$¥])/i.exec(s);
 if(contrast){
  const after=s.slice(contrast.index+contrast[0].length);
  if(/(?:\d+(?:\.\d{1,2})?|\d+\s*块\s*\d)/.test(after))body=after;
 }
 const found=[];
 const add=(m,raw)=>{const v=price(raw);if(v&&v<=max)found.push({v,index:m.index,end:m.index+m[0].length,raw})};
 let m;
 const pre=/(?:usd|us\$|\$|￥|¥)\s*(\d{1,5}(?:\.\d{1,2})?)/gi;
 while((m=pre.exec(body)))add(m,m[1]);
 const post=/(\d{1,5}(?:\.\d{1,2})?)\s*(?:美元|美金|美刀|usd|us\s*dollars?|dollars?|元)(?![a-z])/gi;
 while((m=post.exec(body)))add(m,m[1]);
 const unit=/(?:单价|每只|每个|每件|per\s+unit|each(?:\s+unit)?|(?:unit\s+)?price)\s*(?:为|是|按|调到|改为|报|of|is|at|[:：])?\s*[$]?\s*(\d{1,5}(?:\.\d{1,2})?)/gi;
 while((m=unit.exec(body)))add(m,m[1]);
 const slash=/(\d{1,5}(?:\.\d{1,2})?)\s*(?:\/|每)\s*(?:只|个|件|unit|pc|piece)/gi;
 while((m=slash.exec(body)))add(m,m[1]);
 const lead=/(?:^|[^\d.])(\d{1,5}(?:\.\d{1,2})?)(?=\s*(?:含|包含|包运|包邮|包括|可以|行|成交|deal|with\b|including\b|for\b|per\b|\/|,|，|。|$))/gi;
 while((m=lead.exec(body))){const n=m[0].match(/\d{1,5}(?:\.\d{1,2})?/);const at=m.index+m[0].indexOf(n);add({index:at,0:n},n)}
 const kuai=/(\d{1,4})\s*块\s*(\d)(?!\d)/g;
 while((m=kuai.exec(body)))add(m,m[1]+'.'+m[2]);
 const neg=/(?:\bnot\b|\bno\b|can't|cannot|won't|无法|不能|不是|不接受|而非|而不是)\s*(?:do|offer|at|for|to|按|接受|接受每只|每只)?\s*$/i;
 const seen=new Set(),list=[];
 for(const x of found.sort((a,b)=>a.index-b.index)){
  const key=x.index+':'+x.v;if(seen.has(key))continue;seen.add(key);
  const before=body.slice(Math.max(0,x.index-22),x.index);
  if(neg.test(before))continue;
  list.push(x);
 }
 if(new Set(list.map(x=>x.v)).size>1)return {ambiguous:true};
 return list.at(-1)||null;
}
function interpret(c,text,prev){
 const base={...start(c),...(prev||{})},t={...base};
 const s=String(text??'').normalize('NFKC').trim().replace(/(\d),(?=\d{3}(?:\D|$))/g,'$1').toLowerCase().replace(/\s+/g,' ');
 const answer=(intent,extra={})=>({intent,terms:{...t},warn:'',confidence:'high',needsConfirm:false,...extra});
 const plain=(intent,extra={})=>({intent,terms:{...base},warn:'',confidence:'high',needsConfirm:false,...extra});
 if(!s)return plain('chat',{confidence:'low',needsConfirm:true,warn:'请先输入你的回复。'});
 if(/^(?:那?算了|不做了?|不谈了?|放弃|终止|结束(?:谈判|商谈)?|不成交|不合作了?|拒绝|不谈了|拉倒|不接受(?:这个|这)?(?:价格|价|报价)|(?:no deal|pass|stop|walk away|not interested|drop it))[。.!！~～\s]*$/.test(s)||/^(?:那算了|不做了|不谈了|不谈了|拉倒)/.test(s))
  return plain('stop');
 const scope=outOfScope(s);
 const max=Math.max(c.initial*10,10000);
 if(scope)return plain('outOfScope',{outOfScope:scope,warn:'这句话包含题设外条件：'+OUT_OF_SCOPE[scope]+'。本题只支持单价、定制项与'+(c.id==='cup'?'运费承担方':'交期')+'三项，请改用“自主报价”核对后再发送。'});
 const clarify=warn=>plain('chat',{blocked:true,confidence:'low',needsConfirm:true,warn});
 if(/\d+\.\d{3,}/.test(s))return clarify('美元单价最多保留两位小数，请核对金额后重新报价。');
 if(/总价|合计|总金额|总货款|整单(?:价|金额)|\btotal\b|for the (?:whole|entire) order/.test(s))
  return clarify('这里需要每件商品的美元单价。请将整单金额换算为单价，或点“自主报价”填写。');
 if(/[¥€£]|人民币|欧元|英镑|\b(?:rmb|cny|eur|gbp)\b/.test(s))return clarify('当前案例只支持美元，请按美元单价重新报价。');
 if(/或(?:者)?|二选一|\bor\b/.test(s)&&/\d/.test(s))return clarify('请先选定一种方案，每次只发送一组单价和条款。');
 if(c.id==='bag'&&[...s.matchAll(/(\d+)\s*-?\s*(?:天|日|days?)/gi)].some(m=>![7,21].includes(Number(m[1]))))
  return clarify('本题只支持 7 天加急或 21 天常规交付，请选择一种交期。');
 const picked=pickPrice(s,max);
 if(picked?.ambiguous)return clarify('识别到多个单价，请保留最终要发给买家的一个报价。');
 if(!picked&&/(?:每[只个件]|单价|usd|\$)\s*(?:为|是|按)?\s*[-+]?\d|\d\s*(?:美元|美金|usd)/.test(s))
  return clarify('请核对每件商品的美元单价，或点“自主报价”填写。');
 const original=/原价|维持原报价|保持原价|same price|original price|按原来?的?价/.test(s);
 if(!picked&&original)t.p=c.initial;
 if(picked)t.p=picked.v;
 const inquiry=/[?？]|请问|能否|有没有|是否有|多少钱|怎么|多少|可不可以|可以吗|行吗|能.{0,8}吗|有没|哪|如何|是否|can you|could you|do you|would you|how much|what is|how about|can we/i.test(s);
 const logistics=c.id==='cup'?/货代|自提|运费|物流|运输|freight|shipping|forwarder|collect|pickup|货代费|提货/.test(s):/交[期付货]|加急|时间|天|days?|lead time|delivery|rush|expedite/.test(s);
 // Customisation (gift box / logo)
 const noadd=/不(?:提供|包含|含|要|加|做|用|带|包|印|需要|接受)(?:定制)?(?:礼盒|标志|logo|印|加印)|普通包装|无礼盒|没有礼盒|不要(?:定制)?礼盒|不做(?:定制)?礼盒|取消(?:礼盒|加印)|no\s+(?:custom\s+)?(?:gift\s+)?box(?:es)?|no\s+(?:logo|printing)|without\s+(?:a\s+|the\s+|custom\s+|gift\s+)?(?:boxes|box|logo|printing)|standard packaging|no logo/i;
 const addOn=/礼盒|加印|标志|logo|gift\s*box|gift\s*boxes|custom\s*box(?:es)?|with\s+(?:the\s+)?box(?:es)?|including\s+(?:the\s+)?(?:custom\s+|gift\s+)?box(?:es)?|\bbox(?:es)?\b|printed|printing|branded/i;
 let explicitAdd=false;
 if(noadd.test(s)){t.add=false;explicitAdd=true}
 else if(addOn.test(s)){t.add=true;explicitAdd=true}
 let explicitFee=false;
 if(c.id==='cup'){
  const noFee=/不(?:包(?:含)?|含|愿意)(?:整单)?(?:定制礼盒和)?(?:运费|运输|物流|运(?!费))|不承担运费|不负责运|自提|到付|运费另[计付算]|运费自[理付]|买[方家](?:承担|付|支付|负担|安排|负责)|(?:你们|贵[方司]|您[方们]?|客户|对方).{0,10}(?:运费|货代|运输|承担|支付|负责)|(?:运费|货代|运输|物流).{0,8}(?:你们|贵[方司]|买方|买家|对方)|pick\s*up|pickup|collect|you\s+(?:pay|cover|arrange|handle|bear|take)|your\s+(?:carrier|forwarder|shipping|freight)|buyer\s+(?:pays?|covers?|arranges?|handles?|bears?)|freight\s+(?:is\s+)?(?:on|by)\s+(?:you|buyer)|(?:shipping|freight)\s+(?:is\s+)?(?:on|by)\s+(?:you|buyer)|exclude\s+shipping|shipping\s+excluded|freight\s+collect|(?:arrange|use)\s+(?:your|own)\s+(?:forwarder|carrier)|fob|exw\b|ex\s+works|(?:not|can't|cannot|won't|no)\s+(?:cover|including|include|pay|bear|offer)\s+(?:the\s+)?(?:shipping|freight)|(?:shipping|freight)\s+(?:is\s+)?not\s+included|不接受(?:包运|包含?运费|包邮|承担运费)|exclud(?:e|ing)\s+(?:the\s+)?(?:shipping|freight)/i;
  const feeTrue=/包运|包邮|含运|含运费|包含(?:整单)?运费|运费(?:已|全|都)?(?:包含|含|包)|(?:包含|含|包)[^，。；,.;]{0,10}(?:运费|运输|物流)|(?:我们|我方|卖方|卖家)(?:来|这边)?(?:承担|支付|负责|出|包)?(?:整单)?(?:运费|运输|物流|海运|空运)|(?:运费|运输|物流|海运|空运)(?:由)?(?:我们|我方|卖方|卖家)(?:承担|支付|负责|出|包)?|cover\s+(?:the\s+)?(?:shipping|freight)|(?:shipping|freight)\s+(?:is\s+)?included|include\s+(?:the\s+)?(?:shipping|freight)|including\s+(?:the\s+)?(?:shipping|freight)|with\b.{0,30}\b(?:shipping|freight)\b|free\s+shipping|delivery\s+included|freight\s+included|prepaid\s+(?:shipping|freight)|cif\b|cfr\b|ddp\b|we\s+(?:pay|cover|bear|handle)\s+(?:the\s+)?(?:shipping|freight|transport)/i;
  const shipping=s.replace(/不(?:包含|含|包)(?:定制)?礼盒(?:和|与|及|、)运费/g,'买方自提');
  const a=lastIndex(shipping,noFee),b=lastIndex(shipping,feeTrue);
  if(a&&(!b||a.end>b.index)){t.fee=false;explicitFee=true}
  else if(b){t.fee=true;explicitFee=true}
 }else{
  const clean=s.replace(/不(?:用|需要|想)?加急|无需加急|no\s+rush|without\s+rush|not\s+rush(?:ed)?/gi,' 常规 ');
  const slow=/21\s*(?:天|日|days?)|常规|正常|原交期|原交期|三周|standard|regular|three\s+weeks|21-day|21\s*day/gi;
  const fast=/7\s*(?:天|日|days?)|七天|一周|加急|rush|expedited?|urgent|seven\s+days|one\s+week|7-day/gi;
  const a=lastIndex(clean,slow),b=lastIndex(clean,fast);
  if(a&&(!b||a.index>b.index)){t.fee=false;explicitFee=true}
  else if(b){t.fee=true;explicitFee=true}
 }
 const explicitTerm=explicitAdd||explicitFee;
 const acceptAll=/全部接受|同意全部|全部同意|都可以|接受原条件|照单全收|accept all/.test(s);
 const bare=/^(?:全部接受|同意全部|全部同意|都可以|接受原条件|照单全收|接受|同意|可以|好的|没问题|成交|确认(?:成交|订单|下单)?|就这样|行|好|accept(?:\s+all)?|agreed?|deal|ok(?:ay)?|yes|go ahead)[。.!！~～\s]*$/i.test(s);
 // Pure pleasantries / requests to confirm are conversation, not an offer.
 const social=/^(?:(?:好的?|好|嗯+|哦|ok(?:ay)?|行)[，,。.!！~\s]+)*(?:谢谢|感谢|多谢|收到|明白了?|了解了?|thanks?(?:\s+you)?|thx\b|please\s+(?:confirm|check|advise|reply|let\s+me\s+know)|(?:请|麻烦|辛苦|烦请)(?:你|您)?(?:尽快|及时|再)?(?:确认|回复|查收|安排)|(?:等待|等)(?:你|您)的?确认)/i;
 if(social.test(s)&&!picked)return plain('chat',{confidence:'high'});
 if(acceptAll&&!explicitTerm)Object.assign(t,start(c));
 if(/^(?:不接受|不同意|不可以|不行|不要|拒绝|无法接受|不能接受)/.test(s)&&!picked&&!explicitTerm)
  return plain('chat',{confidence:'low',needsConfirm:true,warn:'这句话可能是在拒绝或讨论，尚未形成完整报价。可以改为明确还盘，或结束谈判。'});
 const offerWord=/同意|接受|可以|好的|没问题|成交|维持|原价|方案|还盘|deal|agreed?|^ok|we offer|i can do|i can offer|we can do|our offer|confirm the (?:order|deal)/i.test(s);
 if(picked||original||explicitTerm||acceptAll||bare||(!inquiry&&offerWord)){
  if(inquiry&&!picked&&!original&&!acceptAll&&!bare&&explicitTerm&&!/(?:改为|改成|调整为|改按|就按|按此|接受|同意|成交|确认|方案|还盘|那就|那按|请按|按.{0,6}(?:算|报|执行))/.test(s))
   return plain(logistics?'ask':'chat',{confidence:'high'});
  if(acceptAll&&!explicitTerm){t.add=true;t.fee=true}
  const fullAccept=acceptAll||bare;
  const solid=fullAccept||(!!picked&&explicitTerm)||(!picked&&!original&&explicitTerm);
  const note=!explicitTerm&&(picked||original)?'未提到其他条款，已沿用上一版；请核对后再发送。':'';
  return answer('offer',{confidence:solid?'high':'low',needsConfirm:!solid,warn:note});
 }
 if(inquiry)return plain(logistics?'ask':'chat',{confidence:'high'});
 if(/^\s*(?:谢谢|感谢|thanks?(?:\s+you)?|thank\s+you|你好|您好|hello|hi|早上好|下午好)[。.!！~～\s]*$/i.test(s))
  return plain('chat',{confidence:'high'});
 return plain('chat',{confidence:'low',needsConfirm:true,warn:'没有识别出明确报价。可以继续沟通，或点“自主报价”核对条款。'});
}
const decimal=n=>(n/100).toFixed(2);
const dollars=(n,fixed=false)=>(n<0?'−':'')+'$'+(Math.abs(n)/100).toLocaleString('en-US',{minimumFractionDigits:fixed||n%100?2:0,maximumFractionDigits:2});
function terms(c,t,en=false){
 const a=c.id==='cup';
 return en?dollars(t.p,true)+' each, '+(t.add?(a?'custom boxes':'logo print'):(a?'standard packaging':'no logo'))+', '+(t.fee?(a?'shipping included':'7-day delivery'):(a?'buyer pickup':'21-day delivery')):
 dollars(t.p,true)+' / '+c.unit+' · '+(t.add?c.add:c.basic)+' · '+(t.fee?c.yes:c.noFee);
}
function reply(c,k,t){
 const s={
 ask:[c.infoEN,c.infoZH],
 chat:['Thanks for your note. Please send us your unit price and terms, and we will review the offer.','收到。请把你们的单价和交易条件发过来，我们再确认是否接受。'],
 missing:[c.id==='cup'?'Custom gift boxes are required for this launch. Could you include them?':'The logo is essential. Can you revise your offer?',c.add+'是这笔订单的必要条件，请保留后重新报价。'],
 over:['That exceeds our budget. Could you revise the price or the delivery arrangement?','这超过了我们的预算，能否调整单价或交付方式？'],
 ok:['That works for us. Please confirm: '+terms(c,t,true)+'.','这个方案可以接受。请确认：'+terms(c,t)+'。'],
 stop:['Understood. Thank you for your time.','明白，感谢你们的时间，期待下次合作。']
 }[k];return {en:s[0],zh:s[1]};
}
function score(c,a) {
 const expected=calc(c,start(c));
 const x=Number(a.extra===expected.extra)*2+Number(a.fee===expected.fee)*2+
 ['income','cost','net'].filter(k=>a[k]===expected[k]).length;
 const alt=calc(c,a.terms);
 return x+Number(!!a.message.trim())+Number(a.result===alt.net)+Number(a.terms.add&&alt.net>=c.goal&&alt.income<=1380000);
}
return {price,check,calc,start,original,judge,interpret,decimal,dollars,terms,reply,score,OUT_OF_SCOPE,outOfScope};
})();
if(typeof module!=='undefined')module.exports=Trade;
