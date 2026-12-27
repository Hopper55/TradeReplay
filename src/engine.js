// Shared deterministic rules. Never delegate a total or an acceptance decision to a model.
const Trade=(()=>{
const price = s=>{
 const v=String(s).trim();
 if(!/^\d{1,5}(?:\.\d{1,2})?$/.test(v))return null;
 const [a,b='']=v.split('.');return Number(a)*100+Number(b.padEnd(2,'0'))||null;
};
const check=t=>t&&Number.isInteger(t.p)&&t.p>=1&&t.p<=9999999&&typeof t.add==='boolean'&&typeof t.fee==='boolean';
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
function interpret(c,text,prev){
 const t={...(prev||start(c))};
 const s=String(text).normalize('NFKC').toLowerCase().trim().replace(/(\d),(?=\d{3}\b)/g,'$1');
 const answer=(intent,warn='')=>({intent,terms:t,warn});
 if(/^(?:拒绝|不接|放弃|终止|不做|停止谈判|不成交|decline|no deal|pass)[。.!！ ]*$/.test(s))return answer('stop');
 const inquiry=/[?？]|请问|能否|有没有|是否有|多少钱|怎么|多少|可不可以|有没|can you|could you|do you|how much|what is|would you/.test(s);
 const logistics=c.id==='cup'?/货代|自提|运费|物流|运输|freight|shipping|forwarder|collect|pickup/.test(s):/交[期付货]|加急|时间|天|days?|lead time|delivery/.test(s);
 if(inquiry&&!/(?:报价|单价为|we offer|we can offer)/.test(s))return answer(logistics?'ask':'chat');
 const specific=s.match(/(?:单价(?:为|是|调至|改为|调整为|调整到)?|每(?:只|个|件)(?:为|收|报)?|报价(?:为|是)?|报价调至|usd|\$|报|调到|改为|price(?: of| is)?)\s*[:：]?\s*[$]?\s*(\d+(?:\.\d+)?)/i)
    ||s.match(/(\d+(?:\.\d+)?)\s*(?:美元|美金|美刀|usd|元|\/只|\/个|per unit)/i)
    ||s.match(/^(\d+(?:\.\d+)?)(?:$|[ ,，]|含|包|每|不)/);
 if(specific){const n=price(specific[1]);if(!n||n>Math.max(c.initial*10,10000))return answer('chat','金额可能是总价，或单价不符合格式。请手动填写每件单价。');t.p=n;}
 if(/原价|维持原报价|same price|original price/.test(s)&&!specific)t.p=c.initial;
 const noadd=/不(?:提供|含|要|加|做|用|带|包|印|需要)(?:定制)?(?:礼盒|标志|logo|印|加印)|普通包装|无礼盒|不加印|取消(?:礼盒|加印)|no (?:logo|gift box)|without (?:a |the )?(?:gift|custom|logo)|standard packaging/.test(s);
 if(noadd)t.add=false;
 else if(/礼盒|加印|标志|logo|gift box/.test(s))t.add=true;
 if(c.id==='cup'){
   if(/不包(?:含)?运|不含运|不承担运费|不负责运|自提|到付|运费另[计付算]|运费自[理付]|买[方家](?:承担|付|支付|负担|安排)|(?:你们|贵[方司]|您[方们]?|客户|对方).{0,9}(?:运费|货代|运输)|运费.{0,6}(?:你|您|买方|买家|贵|客户|对方)|pick.?up|collect|you (?:pay|arrange|cover)|your (?:carrier|forwarder)|exclude shipping|without shipping/.test(s))t.fee=false;
   else if(/包运|包邮|含运|包含.{0,15}运费|(?:我们|我方|卖方).{0,7}(?:运费|运输)|运费.{0,7}(?:我|卖方)|cover (?:the )?(?:shipping|freight)|shipping included|include shipping|free shipping/.test(s))t.fee=true;
 } else {
   if(/21\s*(天|日|days?)|常规|正常|原交期|不加急|不用加急|三周|standard/.test(s))t.fee=false;
   else if(/7\s*(天|日|days?)|七天|加急|rush|seven days/.test(s))t.fee=true;
 }
 if(/全部接受|同意全部|全部同意|都可以|接受原条件|照单全收|accept all/.test(s)&&!specific)Object.assign(t,start(c));
 if(/暂缓|再考虑|还要讨论|不接受|不能|无法|不同意|not accept|cannot|can't/.test(s)&&!specific)return answer('chat','这句话可能是在拒绝或讨论，尚未形成完整报价。');
 if(specific||noadd||/同意|可以|好的|没问题|接受|成交|确认|照单全收|维持|原价|方案|自提|承担|包运|包邮|加急|交货|还盘|礼盒|标志|^好$|^行$|accept|we can|deal|agreed|yes|^ok|we offer|include/.test(s))return answer('offer');
 return answer('chat','未识别为明确报价，可继续沟通或手动核对条件。');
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
 chat:['Please specify the unit price and which terms you can offer. We can then review your proposal.','请告诉我你们能提供的单价和附加条件，我再确认是否合适。'],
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
return {price,check,calc,start,original,judge,interpret,decimal,dollars,terms,reply,score};
})();
if(typeof module!=='undefined')module.exports=Trade;
