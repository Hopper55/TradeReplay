'use strict';
function createShiftUI(){
 const c=CASES.cup, S=createShift(Trade,c);
 const state=()=>{
  db.shifts??={};
  const key='student:'+db.student;
  return db.shifts[key]??=S.start();
 };
 const btn=(key,label,cls='btn',icon='')=>act('shift:'+key,label,cls,icon);
 const link=(key,label,icon)=>btn(key,label,'textlink',icon);
 const solid=(key,label,icon)=>btn(key,label,'btn solid',icon);
 const rows=items=>items.map(([title,amount,cls=''])=>`<div class="sh-row ${cls}"><span>${title}</span><b>${amount}</b></div>`).join('');
 const next=(target='',scroll=true)=>{
  close();save();display(scroll);
  if(target)$(target)?.scrollIntoView({block:'nearest'});
 };
 const risk='本单约定在工厂交接。买方提货后自行安排运输，承担此后的运费和途中风险。装货和清关还需另行约定。';
 const pause='Olivia 已暂停议价。这条时间线不能再报价。';
 const weights='订单结余 30%　客户满意度 25%　主动核实 25%　复盘解释 20%';
 const clock=i=>'09:'+String(i).padStart(2,'0');
 const label=(s,i)=>`<span class="sh-label">${ic(i,16)}${s}</span>`;
 const titles={bill:'一张刚盖好章的结算单',manager:'经理叫住了你',power:'只有你还记得这五分钟',test:'同一批货，运费变了',done:'第一单，归档'};
 const timelines=g=>g.lines.map((x,i)=>`<div class="sh-row"><span>第 ${i+1} 条时间线 · ${x.deal?money(x.bill.net):'未成交'}${i?'':' · 首次锁定'}</span>${link('history:'+i,'看记录','file')}</div>`).join('');
 function page(){
  const g=state(),m=g.stage==='mail',r=g.run;
  const title=m?(r.from?'再谈一次，换个结局':'第一天，第一单'):titles[g.stage];
  const n=m?g.lines.length+1:g.lines.length;
  const stage=({mail:desk,bill:bill,manager:manager,power:power,test:exam,done:finish})[g.stage];
  return `<div class="sh">
   <div class="sh-head"><div><div class="sh-kicker"><span>入职挑战</span>　第一章　/　原价的代价</div><h1>${title}</h1></div>
   <div class="sh-meta"><span>${m?`时间线 ${String(n).padStart(2,'0')}`:g.stage==='test'?'独立考核':'档案 TR-001'}</span><strong>${ic('history',20)} ${clock(m?(r.started?2:0):g.stage==='done'?15:g.stage==='test'?10:5)}</strong></div></div>
   ${stage(g,g.lines.at(-1))}
   <div class="sh-bottom"><span>${ic('user',16)} 实习业务员　${H(db.student)}　·　远航贸易</span><div>${g.lines.length?link('archive','时间线档案','history'):''}${link('guide','挑战规则','help')}</div></div>
   </div>`;
 }
 function letter(fresh){
  return `<article class="sh-letter">
  <header><div>${label(fresh?'未读询盘':'客户来信','mail')}<h2>Olivia Bennett</h2><p>Northbay Gifts　·　美国，西雅图</p></div>${postmark(c)}</header>
  <div class="sh-subject">首批订购　/　1,000 只定制保温杯</div>
  <div class="sh-letter-body"><div><p>“每只 <strong>$10</strong> 可以。你们能把定制礼盒和运费也包进去吗？如果首发顺利，下季度我们可能再订 5,000 只。”</p>
  <details><summary>查看英文原信</summary><p lang="en">${H(c.en)}</p></details></div>${shiftSketch()}</div></article>`;
 }
 function memo(){
  return `<div class="sh-memo"><div>${ic('file',18)} 经理便签</div><p>第一单交给你了。礼盒要保留，这单至少要留下 <b>$800</b>。</p><small>追加采购没签字，先别算进去。</small><footer>—— 林经理</footer></div>`;
 }
 function first(){
  const choice=(i,k,text,icon)=>btn(k,`<span>0${i}</span>${ic(icon,21)}<strong>${text}</strong>${ic('arrow',20)}`,'sh-choice');
  return `<section class="sh-choices"><h2>你打算先做什么？</h2>
   ${choice(1,'agree','直接答应买家的条件','mail')}${choice(2,'book','先翻成本簿，查一查账','book')}${choice(3,'ask','先问 Olivia 一个问题','chat')}</section>`;
 }
 const hintText=level=>level===1?'同一批货，两边找的承运人，收费一定一样吗？':'试着问她：“贵方能安排提货吗？整单要付多少运费？”';
 function ledger(r){
  const f=S.facts(r.events);
  return `<aside class="sh-ledger" id="shLedger"><header>${label('内部资料　/　TR-001','ledger')}<h2>订单成本簿</h2></header>
   <p>本单数量　1,000 只</p>
   ${rows([['基础成本 / 只',money(c.base,true)],['定制礼盒 / 只',f.box?money(c.extra,true):'待查价'],['我方包运 / 整单',money(c.fee)],['买方自提 / 整单',f.cost?'已核实　'+money(S.pack):f.pickup?'待核实':'未知'],['经理目标',`≥ ${money(c.goal)}`,'sh-total']])}
   ${f.box?'<p>包装报价单已核对，共 $600。</p>':btn('box','查看包装报价单','btn','file')}
   ${f.pickup&&!f.cost?'<p class="sh-ink">有货代，费用还没问。</p>':''}
   ${f.future?'<p>追加采购未承诺。</p>':''}
   <hr/><div class="sh-actions">${link('hint',f.help===1?'再给个问法':f.help?'查看提示':'向经理求助','bulb')}${link('rules','查看评分')}</div>
   ${f.help?`<p class="sh-ink">${hintText(f.help)}</p>`:''}<div class="sh-mobile">${link('compose','回到回信','mail')}</div></aside>`;
 }
 function draft(r){
  const f=S.facts(r.events);
  if(r.pending){
   const p=r.pending,t=p.t;
   return `<section class="sh-form" id="shForm">${label('正式报价前　/　核对条款','file')}<h3>${Trade.terms(c,t)}</h3>
    <p>${H(p.text)}</p>${!t.fee?`<p class="sh-danger">${risk}</p>`:''}
    ${p.estimate?`<p>你的判断　${H(p.estimate)}　${p.trial?`我方预计结余 <b>${money(Trade.calc(c,t).net)}</b>`:link('trial','展开我方试算')}</p>`:
    `<p>先估一下，这单能留下多少钱？</p><div class="sh-actions">${['会亏损','保本至未达标','能达标'].map((v,i)=>btn('estimate:'+i,v)).join('')}</div>`}
    <div class="sh-actions">${btn('edit','改一改')}${p.estimate?solid('send','发送正式报价','send'):''}</div>
    <small>这是第 ${f.offers+1} 次正式报价。Olivia 最多考虑三次。</small></section>`;
  }
  return `<section id="shForm" class="sh-form">
   ${r.accepted?`<div class="sh-ok"><b>Olivia 已同意</b><p>${Trade.terms(c,r.accepted.t)}</p>${solid('accept','确认成交并结算','check')}</div>`:''}
   ${f.offers<3?`<label for="shiftText">${r.choice==='ask'&&!r.events.some(e=>e.reply)?'你想向 Olivia 确认什么？':'给 Olivia 回信'}</label>
   <textarea rows="3" maxlength="400" id="shiftText" placeholder="用中文或英文提问，也可以直接写报价。">${H(r.draft)}</textarea>
   <div class="sh-actions">${link('manual','填写报价单','file')}${link('hint','提示','bulb')}${solid('review','核对回信','send')}</div>
   <small>追问不限次数。正式报价最多三次。</small><div class="sh-mobile">${link('ledger','翻成本簿','book')}</div>`:`<p>${pause}${r.accepted?'仍可按已接受的条件成交。':''}</p>`}
   <div>${link('stop','本轮放弃成交')}</div>
   </section>`;
 }
 function eventText(e){
  if(e.type==='box')return '包装报价单 · 定制礼盒每只 $0.60，合计 $600。';
  if(e.help)return '经理提示 · '+hintText(e.help);
  return `<b>我</b>　${H(e.text)}<br><b>Olivia</b>　${H(e.reply)}`;
 }
 function desk(g){
  const r=g.run;
  if(!r.started)return `<div class="sh-desk sh-intro"><div class="sh-main">${letter(true)}${first()}</div><div class="sh-props">${memo()}${shiftBook()}</div></div>`;
  const reaction=r.events.length?'':r.choice==='ask'?'林经理把电话放下了。“她还在线。你最想弄清楚的是什么？”':r.choice==='agree'?'林经理按住了信封。“等一下。你知道答应的这两项要花多少钱吗？”':'林经理递给你一本成本簿。“先把每笔钱的去向弄明白。”';
  const last=r.events.at(-1);
  return `<div class="sh-desk sh-live"><div class="sh-main">${letter(false)}
   ${r.from&&r.events.length===r.from.index?`<div class="sh-echo">${ic('history')} 时间已回溯。你保留了记忆，Olivia 只记得此刻之前的往来。</div>`:''}
   ${r.events.length>1?`<details class="sh-log"><summary>查看前 ${r.events.length-1} 条记录</summary>${r.events.slice(0,-1).map(x=>`<p>${eventText(x)}</p>`).join('')}</details>`:''}
   <div class="sh-feedback" id="shFeedback">${last?eventText(last):reaction}</div>${draft(r)}
  </div>${ledger(r)}</div>`;
 }
 function dual(x){
  if(!x.deal)return '<p>没有确认订单，本次不计收入与结余。</p>';
  const b=x.bill,d=x.deal;
  return `<div class="sh-double"><section><h3>我方账本</h3>${rows([['货款收入',money(b.income)],['基础成本',money(-b.base)],['定制礼盒',money(-b.extra)],['运输费用',money(-b.fee)],['本单结余',money(b.net),'sh-total']])}</section>
   <section><h3>买方账本</h3>${rows([['货款支出',money(b.income)],['提货运费',money(d.spend-b.income)],['实际总支出',money(d.spend),'sh-total']])}<p>${!d.t.fee?risk:'由我方安排并支付本单运费。'}</p></section></div>`;
 }
 function stampFor(x){
  const s=!x.deal?'未成交':x.bill.net<c.goal?'未达标':S.better(x)?'双赢':'达标';
  return `<span class="chop sh-stamp">${s}</span>`;
 }
 const comparison=(a,b)=>`我方结余 ${signed(S.net(b)-S.net(a))}。${b.deal&&a.deal?'买方支出 '+signed(b.deal.spend-a.deal.spend)+'。':'未成交按零结余对比。'}`;
 function bill(g,x){
  return `<article class="sh-page"><header><div>${label('远航贸易　/　出口一部','file')}<h2>保温杯订单结算单</h2></div>${stampFor(x)}</header>
  ${x.deal?`<p>${Trade.terms(c,x.deal.t)}　×　1,000 只</p><p>Olivia　“${H(x.events.filter(e=>e.type==='offer').at(-1).reply)}”</p>`:''}
  ${dual(x)}${g.lines.length>1?`<p class="sh-ink">对比首次判断　${comparison(g.lines[0],x)}</p>`:''}
  <div class="sh-actions">${link('rules','评价依据')}${solid('manager','去听经理怎么说','chat')}</div></article>`;
 }
 function comment(x){
  if(!x.deal)return '这一单没有成交。再给你一次机会，你最想先问什么？';
  const delta=S.net(x)-c.goal;
  if(delta<0)return (S.net(x)<0?'客户没砍价，我们却亏了 '+money(-S.net(x))+'。':'这单还有结余。')+'离目标差 '+money(-delta)+'。如果回到五分钟前，你会多问客户哪一个问题？';
  if(S.better(x))return '你比包运参考方案多留了 '+money(x.bill.net-S.B.net)+'，客户也少付了 '+money(S.B.spend-x.deal.spend)+'。这笔钱是怎么省下来的？';
  if(!x.deal.t.fee)return `${delta?`你超过目标 ${money(delta)}。`:'刚好达标。'}和每只 $10 自提相比，客户多付 ${money(x.deal.spend-S.C.spend)}。这会改变她下次下单的想法吗？`;
  return '这单完成了目标。如果换一家承运人，能不能让双方都省下一点？';
 }
 function manager(g,x){
  return `<article class="sh-page sh-brief">${label('09:05　/　经理办公室','chat')}
   ${x.deal?`<p>你刚发出的那句话　“${H(x.deal.text)}”</p>`:''}
   <blockquote>“${comment(x)}”</blockquote><p>林经理把账本推到你面前。${link('accounts','翻开刚才的两本账')}</p>
   <div class="sh-case">${rows([['参考 A　$10 包运','我方 −$100　买方 $10,000'],['参考 B　$10.90 包运','我方 $800　买方 $10,900'],['方案 C　$10 自提','我方 $900　买方 $10,800']])}</div>
   <label for="shExplain">对比这三笔账，哪句话准确？</label>
   <select id="shExplain"><option value="">选择你的判断</option><option value="transfer">A 换到 C，双方各省了 $100</option><option value="share">B 换到 C，双方各改善 $100</option><option value="same">A 和 B 换到 C，客户都更省钱</option></select>
   <label for="shReason">你为什么这么选？给经理留一句话</label>
   <textarea rows="2" id="shReason" maxlength="240" placeholder="我选择这份报价，是因为……">${H(x.reason)}</textarea>
   <div class="sh-actions"><small>判断题计 20 分，文字理由留给老师评阅。</small>${solid('answer','说完，回到座位','arrow')}</div></article>`;
 }
 function score(x){
  const p=x.points;
  return `<div class="sh-eval">${rows([['订单结余',p.profit+' / 30'],['客户满意度',p.buyer+' / 25'],['主动核实',p.evidence+' / 25'],['复盘解释',x.explain===null?'待回答':p.review+' / 20'],['本轮成绩',x.explain===null?'待完成':S.sum(x)+' / 100','sh-total']])}
  ${x.explain!==null?`<p>${p.review?'判断正确。':'再看看客户的支出。'}A → C 是成本转移，我方多留 $1,000，客户多付 $800。B → C 节省了 $200 运费，双方各改善 $100。</p><p>我的理由　${H(x.reason)}</p>`:''}</div>`;
 }
 function power(g,x){
  return `<section class="sh-page sh-power"><div class="sh-reveal">${shiftWatch(5)}
   <div><div class="sh-kicker">特殊能力　 /　 时间回溯</div><h2>秒针，开始倒着走了。</h2>
   <p>经理刚走，你的怀表响了。秒针往回跳了一格，桌上竟浮现出 09:00 那封未读邮件的影子。</p>
   <p><strong>你能让时间倒流五分钟。</strong> 记忆跟着你走，客户和账本会回到当时。你也可以让时间继续。</p></div></div>
   <div class="sh-actions">${solid('pick','发动能力 · 回溯时间','history')}${btn('test','不发动，接下一单','btn','arrow')}</div>
   <p class="sh-summary">${stampFor(x)} <b>第 ${g.lines.length} 条时间线　${S.sum(x)} 分</b>　${g.lines.length===1?'首次判断已锁定':comparison(g.lines[0],x)}</p>
   <details class="sh-log"><summary>看评分、两份账和经理批注</summary>${score(x)}${dual(x)}<p>${comment(x)}</p></details></section>`;
 }

 function exam(g){
  const t=g.test,f=t.fields,last=t.attempts.at(-1);
  const field=(id,label,placeholder='整单美元')=>`<label>${label}<input data-field="${id}" inputmode="decimal" maxlength="10" placeholder="${placeholder}" value="${H(f[id])}"></label>`;
  return `<article class="sh-page sh-exam">${label('独立考核　/　重新报价','file')}<h2>“货代刚发来了新运价。”</h2>
   <p>Olivia 的货代现在要收 <b>$1,100</b>。买家还能接受上次的包运参考方案，不愿再多花。请重新报价，确保我方至少留下 $800。</p>
   <p>仍是 1,000 只。每只基础成本 $8.50，礼盒 $0.60 必须保留。我方包运整单 $1,000。</p>
   ${last?`<p class="sh-ink" role="status">${last.ok?'上次在提示下答对了。请合上提示，独立完成一次。':'还没过关。对照谁在付运费，重新算一遍。'}　${link('look','回顾首单')}</p>`:''}
   <div class="sh-fields">
    ${field('copy','照搬 $10 自提，客户共花多少？')}
    <label>这次谁负责运费？<select data-field="delivery"><option value="">选择运输方式</option><option value="seller" ${f.delivery==='seller'?'selected':''}>我方包运</option><option value="buyer" ${f.delivery==='buyer'?'selected':''}>买方自提</option></select></label>
    ${field('price','你的新单价','每只美元')}${field('profit','我方结余')}${field('spend','客户实际总支出')}</div>
   ${f.delivery==='buyer'?`<p>${risk}</p>`:''}
   <p class="hint">只填数字，不加货币符号。每次提示都会留档，使用提示后可重新独立作答。</p>
   ${t.level?`<p class="sh-ink">${t.level===1?'分开算货款与运费。怎样避免为运输多花钱？':'比较两种承运费。先算卖方包运时，覆盖成本和目标所需的货款。'}</p>`:''}
   <div class="sh-actions">${link('testhint',t.level?'再看一步':'要一个提示','bulb')}${solid('grade','交给经理核账','check')}</div></article>`;
 }
 function finish(g,x){
  const t=g.test,first=g.lines[0],a=t.attempts.at(-1);
  return `<article class="sh-page"><header><div>${label('远航贸易　/　入职考核','file')}<h2>这次，你没照搬旧报价。</h2></div><span class="chop sh-stamp">过关</span></header>
   <p>货代涨价后照搬自提，客户要花 $11,100。你改为每只 $${H(a.fields.price)} 包运，公司留下 $800，客户少花 $200。</p>
   ${rows([['首次判断 · 锁定',S.sum(first)+' 分 · '+(first.deal?money(S.net(first)):'未成交')],['回溯改进 · 最近一次',g.lines.length>1?(S.sum(x)-S.sum(first)>0?'+':'')+(S.sum(x)-S.sum(first))+' 分 · '+signed(S.net(x)-S.net(first)):'未发动'],['变式迁移 · 独立完成','第 '+t.attempts.length+' 次 · 最高提示 '+Math.max(...t.attempts.map(s=>s.level))+' 级']])}
   <p class="sh-ink">林经理批注　同样的报价，换个运费，结果就不同。记住今天你问得最值钱的那个问题。</p>
   <div class="sh-actions">${btn('archive','查看时间线','btn','history')}${solid('export','导出我的答卷','download')}</div>
   <p class="hint">挑战已保存至本机编号 ${H(db.student)}。${act('student','换一个编号重新挑战','textlink')}</p></article>`;
 }
 function input(el){
  const g=state();
  if(el.id==='shiftText')g.run.draft=el.value;
  else if(el.id==='shReason')g.lines.at(-1).reason=el.value;
  else if(el.dataset.field){
   g.test.fields[el.dataset.field]=el.value;
   if(el.dataset.field==='delivery')display(false);
  }else return;
  save();
 }
 function packet(r,t,text,intent){
  return {id:c.id,text,t,intent,history:r.events.filter(e=>e.reply).slice(-2).flatMap(e=>[e.text,e.reply])};
 }
 async function speak(op,data){
  try{return cloud?await cloud.call(op,data):await api(op,data)}
  catch{
   if(cloud)disableCloud();
   else aiOn=false;
   toast('买家连接中断，已切回规则。进度保留。');
   return null;
  }
 }
 function intro(result){
  const zh=result?.intro?.zh;
  // Buyer voice can add a short greeting. Claims, conditions and pricing stay in the event.
  return typeof zh==='string'&&zh.length<78&&!/[\p{N}\p{Sc}零一二三四五六七八九十百千万亿两]|预算|费|承诺|追加|签约|自提|提货|货代|同意|成交|拒绝|接受|上限|运价|成本/iu.test(zh)?zh:'';
 }
 async function review(g){
  const r=g.run,text=r.draft.trim(),f=S.facts(r.events);
  if(!text)return toast('先写一句想对 Olivia 说的话。');
  const prior=f.last?.t||Trade.start(c);
  let ans=S.parse(text,r.events);
  if(ans.type==='blocked')return toast(ans.warn+' 也可以填写报价单。');
  if(ans.type==='stop')return go('stop');
  if(aiOn&&ans.type==='other'){
   const ai=await speak('scan',packet(r,prior,text));
   if(ai?.intent==='ask')ans={type:'clarify'};
   if(ai?.intent==='offer')return go('manual');
  }
  if(ans.type==='offer'){
   r.pending={text,t:ans.t};return next('#shForm',false);
  }
  const result=aiOn?await speak('respond',packet(r,prior,text,'chat')):null;
  r.events.push({type:ans.type,text,reply:intro(result)+S.responses[ans.type]});
  r.draft='';next('#shFeedback',false);
 }
 async function send(g){
  const r=g.run,p=r.pending;
  if(!p?.estimate||S.facts(r.events).offers>=3)return;
  const data=packet(r,p.t,p.text,'offer');
  // Only the bundled build has local limits. Other builds use the existing server judge.
  const result=LOCAL_LIMITS?Trade.judge(c,p.t,LOCAL_LIMITS.cup):await api('respond',data);
  const voice=aiOn&&LOCAL_LIMITS?await speak('respond',data):result;
  S.quote(r,p,result,intro(voice));
  next('#shFeedback',false);
 }
 function history(x){
  return `${score(x)}${dual(x)}<h3>经理批注</h3><p>${comment(x)}</p><h3>来往记录</h3>${x.events.map(e=>`<p>${eventText(e)}${e.estimate?`<br>发送前判断　${H(e.estimate)}`:''}</p>`).join('')}`;
 }
 function reverse(g,index){
  S.rewind(g,index);
  next();
  const reel=document.createElement('div');
  reel.className='sh-reverse';
  reel.style.setProperty('--turn',index?'-378deg':'-390deg');
  reel.innerHTML=shiftWatch(5)+'<strong>时间回溯</strong><span>09:05　→　'+clock(index?2:0)+'</span>';
  document.body.append(reel);
  setTimeout(()=>reel.remove(),matchMedia('(prefers-reduced-motion:reduce)').matches?180:1350);
 }
 async function go(k,value){
  const g=state(),r=g.run,x=g.lines.at(-1),f=S.facts(r.events);
  switch(k){
   case 'guide':return open('入职挑战',`<p>你是远航贸易的实习业务员。先做一个决定，再自由回信。查资料和追问都不计次数，正式报价最多三次。对方同意后，你来确认成交。</p><p>结算、回答经理的问题，再决定是否回溯时间。首次结果会锁定，回溯另存为一条时间线。独立完成变式才能过关。</p><p>${weights}</p><p>挑战按本机匿名编号保存。练习、挑战的进度分别记录。使用虚构资料，关闭隐私窗口或清理站点数据会丢失本地进度。</p>`,solid('rules','了解计分'));
   case 'rules':return open('评价怎么计算',`<p>${weights}</p><p>按每 $1,000 结余折合 30 分，封顶 30。客户满意度依据总支出分档，反复正式改价每次再扣 3 分。未成交两项为零。</p><p>核查包装 5 分、问清自提费 15 分、确认追加意向 5 分。每项一次，重复追问不扣分。比较双方变化的判断题 20 分，理由原文交老师核对。</p><p>首次判断、最新改进、变式作答分开记录。回溯不更改首次记录。过关章只看变式是否独立完成。</p>`,act('close','明白了','btn solid'));
   case 'compose':$('#shForm')?.scrollIntoView({block:'center'});return;
   case 'ledger':$('#shLedger')?.scrollIntoView({block:'center'});return;
   case 'book':case 'ask':case 'agree':{
    r.started=true;r.choice=k;
    if(k==='agree')r.draft='每只 10 美元，含定制礼盒，由我方包运。';
    return next(k==='book'?'#shLedger':'#shFeedback',false);
   }
   case 'box':if(!f.box)r.events.push({type:'box'});return next('#shLedger',false);
   case 'hint':{
    const help=Math.min(2,f.help+1);
    if(help!==f.help)r.events.push({type:'hint',help});
    save();display(false);return open('经理提示 · '+help+' 级',`<p>${hintText(help)}</p><p class="hint">已记录提示等级，不扣分。</p>`,(help===1?btn('hint','参考问法'):'')+act('close','回到谈判','btn solid'));
   }
   case 'manual':return open('填写报价单',`<p>本单保留定制礼盒，数量 1,000 只。</p><label>每只美元单价<input id="shPrice" inputmode="decimal" maxlength="8" placeholder="输入单价"></label><label>运输<select id="shDelivery"><option value="yes">卖方包运</option><option value="no">买方自提</option></select></label>`,solid('manualcheck','核对条款'));
   case 'manualcheck':{
    const p=Trade.price($('#shPrice').value);
    if(!p)throw Error('请填正确的美元单价，最多两位小数。');
    const t={p,fee:$('#shDelivery').value==='yes',add:true};
    r.pending={t,text:'我方报价：'+Trade.terms(c,t)};r.draft=r.pending.text;
    return next('#shForm',false);
   }
   case 'review':return review(g);
   case 'estimate':r.pending.estimate=['会亏损','保本至未达标','能达标'][+value];return next('#shForm',false);
   case 'trial':r.pending.trial=true;return next('#shForm',false);
   case 'edit':r.pending=null;next('#shForm',false);$('#shiftText')?.focus();return;
   case 'send':return send(g);
   case 'accept':return open('确认这笔生意',`<p>${Trade.terms(c,r.accepted.t)}</p>${!r.accepted.t.fee?`<p>${risk}</p>`:''}<p>本次结算仅计首批 1,000 只。${x?'另存为新时间线。':'首次结果将被锁定。'}</p>`,act('close','再想想','btn')+solid('deal','成交，盖章'));
   case 'stop':return open('结束这次谈判？','<p>本轮将记为未成交。结算后仍然可以听取经理的意见。</p>',act('close','继续谈','btn')+solid('quit','结束本轮'));
   case 'deal':case 'quit':S.settle(g,k==='deal',now());return next();
   case 'manager':g.stage='manager';return next();
   case 'accounts':return open('订单账本',dual(x),'',true);
   case 'answer':S.reflect(x,$('#shExplain').value,$('#shReason').value);g.stage='power';return next();
   case 'pick':return open('你想回到哪一刻？',`<p>已经发生的事会留在档案里。只有此前查到的资料会跟着你回来。</p><div class="sh-pick">${btn('rewind:0','09:00　第一封未读询盘','btn','mail')}${x.events.map((e,i)=>e.type==='offer'&&i?btn('rewind:'+i,'发送之前　'+H(e.text),'btn','history'):'').join('')}</div>`);
   case 'rewind':return reverse(g,Number(value));
   case 'test':g.stage='test';return next();
   case 'testhint':g.test.level=Math.min(2,g.test.level+1);return next('.sh-exam .sh-actions',false);
   case 'look':g.test.level=Math.max(1,g.test.level);save();return open('首单复盘 · 记为辅助',history(x),'',true);
   case 'grade':S.examine(g,g.test.fields);return next();
   case 'history':return open('时间线 '+(+value+1),history(g.lines[value]),btn('archive','返回档案'),true);
   case 'archive':{
    const show=g.stage!=='mail'&&g.stage!=='test';
    const archive=show?timelines(g):'<p>当前正在独立作答，先前的账单暂时封存。</p>';
    return open('时间线档案',`${archive}<h3>变式迁移</h3>${g.test.attempts.map((a,i)=>`<p>第 ${i+1} 次　${a.ok?'正确':'需重算'}　提示 ${a.level} 级</p>`).join('')||'<p>尚未提交</p>'}`,show?solid('export','导出挑战答卷','download'):'');
   }
   case 'export':return download('重谈一单-入职挑战-'+db.student+'.json',JSON.stringify({format:'TradeReplay-Challenge-1',student:db.student,lines:g.lines,test:g.test},null,2),'application/json');
  }
 }
 return {page,go,input};

}
