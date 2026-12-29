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
  else if(scroll&&matchMedia('(max-width:800px)').matches)$('.hs-head')?.scrollIntoView({block:'start'});
 };
 const risk='本单约定在工厂交接。买方提货后自行安排运输，承担此后的运费和途中风险。装货和清关还需另行约定。';

 const story=harborStory(S,Trade), weights='结余 30 分　客户感受 25 分　核实信息 25 分　复盘 20 分';
 const hintText=n=>n===1?'我有两张名片，一张是咱们车队的。另一张，你得跟她要。':'你可以问她：“如果让你们的货代来提货，整票要花多少钱？”';
 const clock=i=>'09:'+String(i).padStart(2,'0');
 const timelines=g=>g.lines.map((x,i)=>`<div class="sh-row"><span>第 ${i+1} 条时间线 · ${x.deal?money(x.bill.net):'未成交'}${i?'':' · 首次锁定'}</span>${link('history:'+i,'看记录','file')}</div>`).join('');
 const choice=(key,text,icon='arrow',aux='')=>btn(key,`${ic(icon,20)}<span>${H(text)}${aux?`<small>${H(aux)}</small>`:''}</span>${ic('right',17)}`,'hs-choice');
 const heading=(k,t)=>`<div class="hs-cap">${k}</div><h2>${t}</h2>`;
 const tools=(...items)=>`<div class="hs-tools">${items.join('')}</div>`;
 const actions=(...items)=>`<div class="hs-actions">${items.join('')}</div>`;
 const quotes=(s,who='你')=>`<div class="hs-quote"><b>${who}</b>　${H(s)}</div>`;
 const billLink=()=>link('accounts','查看双方账本','ledger');
 const drawer=()=>link('ledger','成本簿','book');
 const speakers={lin:'林岚',close:'林岚',olivia:'Olivia Bennett',watch:'只有你听见了'};
 function scene(face,aside,speech,body,extra=''){
  const name=speakers[face],role=face==='olivia'?'西雅图 · 采购负责人':face==='watch'?'':'出口一部 · 业务经理';
  return `<div class="hs-stage ${extra}"><section class="hs-view">
   <div class="hs-frame ${face}" role="img" aria-label="${name}"></div>
   <div class="hs-caption" aria-live="polite">
   <div class="hs-person"><b>${name}</b><span>${role}</span></div>
   <p>${H(speech)}</p></div>
   </section><section class="hs-paper">${aside?`<p class="hs-aside">${H(aside)}</p>`:''}${body}</section></div>`;
 }
 function page(){
  const g=state(),r=g.run,x=g.lines.at(-1),mail=g.stage==='mail';
  const time=mail?r.started?Math.min(4,1+r.events.length):0:g.stage==='test'?10:g.stage==='done'?15:5;
  const stage=({mail:desk,bill:manager,manager,power,test:exam,done:finish})[g.stage];
  const n=g.lines.length+(mail?1:0);
  return `<div class="hs">
   <div class="hs-head"><span><i></i> 第一章 <em>/</em> 咖啡还没凉</span>
   <span class="hs-clock">${ic('history',17)} ${clock(time)}<em>/</em> 时间线 ${String(n).padStart(2,'0')}</span></div>
   ${stage(g,x)}
   <footer class="hs-foot"><span>远航贸易　·　实习生 ${H(db.student)}</span>
   <div>${link('inbox','买家原信','mail')}${g.lines.length?link('archive','时间线','history'):''}${link('guide','玩法','help')}</div></footer>
   </div>`;
 }
 function desk(g,x){
  const r=g.run,f=S.facts(r.events),memory=story.echo(x);
  if(!r.started){
   const returning=!!r.from;
   const line=returning?'哎，你怎么知道我的笔要掉？……算了，先帮我回一下西雅图那封信。':'我去续杯咖啡。这封信，你来回？就两件事，礼盒别拿掉，这单给咱们留够 $800。';
   const message=returning?'你伸手接住了那支红铅笔。林姐愣了一下。':'林姐把文件夹推给你。红铅笔啪嗒一声掉在地上。';
   return scene('lin',message,line,
    `<div class="hs-letter"><div class="hs-letter-top"><span>${ic('mail',17)} 未读来信</span><small>SEATTLE　/　01</small></div><h2>Olivia Bennett</h2>
    <p>首批 <b>1,000</b> 只保温杯，每只 <b>$10</b> 没问题。礼盒和运费也能包进去吗？卖得好的话，下季度我们可能再拿 5,000 只。</p>
    ${link('inbox','英文原信','translate')}</div>
    <div class="hs-prompt">${returning?'这一次，你先做什么？':'你接过文件夹。'}</div>
    ${returning&&memory?choice('quick:'+memory,story.questions[memory],'history','你记住了这句话'):''}
    ${choice('book','翻开成本簿，看看钱花在哪儿','book')}
    ${choice('ask','先跟 Olivia 聊两句','chat')}
    ${choice('agree','就按她说的，十美元全包','send')}`,'hs-first');
  }
  if(r.pending)return offerSheet(g,r.pending);
  if(r.screen==='book')return book(r,f);
  if(r.screen==='manual')return manual(r,f);
  return talk(g,r,f);
 }
 function ledger(r){
  const f=S.facts(r.events);
  return `<div class="hs-ledger">
   ${rows([['真空杯　1,000 只',money(c.base*c.qty)],['定制礼盒',f.box?'$600':'待查价'],['我方车队 · 整票',money(c.fee)],['对方提货 · 整票',f.cost?'已核实　'+money(S.pack):f.pickup?'有车，待询价':'未知'],['我方结余目标','≥ '+money(c.goal),'sh-total']])}
   </div>${f.box?'<p class="hs-note">包装厂回执　1,000 × $0.60，含定制印刷。</p>':choice('box','拆开包装厂的报价单','file')}`;
 }
 function book(r,f){
  const voice=f.box?'我刚在仓库看了样品。盒子挺漂亮，一个六十美分。一千个加起来，可就不少了。':'找最底下那张，包装厂早上才送来的。杯身的八块五，可没算这个盒子。';
  return scene(f.box?'close':'lin',f.box?'回执上盖着包装厂的红章。':'纸页里夹着一张对折的报价单。',voice,
   heading('内部资料　/　TR-001','首批成本簿')+ledger(r)+actions(btn('ask','去问买家','btn','chat'),solid('manual','拟一份报价','edit'))+tools(link('hint','问林姐','bulb'),r.accepted?link('ask','查看客户确认'):link('stop','放弃这一单')));
 }
 function talk(g,r,f){
  const e=r.events.filter(e=>e.reply).at(-1),frozen=f.offers>=3,opening=!e,accepted=r.accepted;
  let aside=opening?'西雅图已经傍晚。她刚把店里的灯打开。':frozen?'她合上手边的采购夹。':e.type==='cost'?'你听见她在电话那头翻找一张运单。':f.offers===2?'这次她回复得很短。':'她把手里的样杯放到一边。';
  const remembered=g.lines.at(-1)?.talk?.carry;
  const memory=r.from&&!r.events.some(e=>e.type===remembered)&&remembered;
  let questions=story.topics(r);
  if(memory&&questions.includes(memory))questions=[memory,...questions.filter(q=>q!==memory)];
  if(memory&&!questions.includes(memory))questions.unshift(memory);
  const bubbles=questions.slice(0,accepted?1:3).map(id=>choice('quick:'+id,story.questions[id],id===memory?'history':'chat')).join('');
  const order=accepted?`<div class="hs-order"><span class="hs-seal">已同意</span><strong>${money(accepted.t.p,true)} / 只</strong>
   <p>1,000 只 · 定制礼盒 · ${accepted.t.fee?'卖方包运':'买方自提'}</p>${!accepted.t.fee?`<p class="hs-note">${risk}</p>`:''}
   ${solid('deal','签下这单','check')}</div>`:'';
  const composer=`<details class="hs-free"><summary>${ic('edit',16)} 自己写一句</summary>
    <textarea id="shiftText" maxlength="400" rows="2" placeholder="中文或英文都可以。报价会先给你核对。">${H(r.draft)}</textarea>${actions(solid('review','回复','send'))}</details>`;
  return scene('olivia',aside,story.buyerLine(r),
   `${heading(`Northbay Gifts　/　${f.offers?`已报价 ${f.offers} 次`:'正在交谈'}`,accepted?'她点头了。':frozen?'她不想再改了。':opening?'你想先问什么？':'你怎么回？')}
   ${e?quotes(e.text,'刚才你说'):''}${r.from&&r.from.index&&r.events.length===r.from.index?'<p class="hs-note">秒针停住。那封报价还没发出去。</p>':''}${order}
   ${frozen?'':bubbles+(!accepted?choice('manual',f.offers?'换一份报价':'我想好了，给她报价','file'):'')+composer}
   ${tools(drawer(),e?link('thread','往来记录','mail'):'',!frozen&&accepted?link('manual','重新报价'):!frozen?link('hint','问林姐','bulb'):'',link('stop','放弃成交'))}`);
 }
 function manual(r,f){
  const prev=f.last?.t??Trade.start(c);
  const price=r.price??Trade.decimal(prev.p),seller=(r.carrier??(prev.fee?'seller':'buyer'))==='seller';
  return scene('olivia',f.offers?'这次她把笔停在了价格那一栏。':'你把报价纸转到自己面前。',f.cost?'我这边的运费你也知道了。你给我个准数，我好跟同事交代。':'盒子得留着。你给我写清楚，是你们送过来，还是我去取。',
   `${heading('1,000 只保温杯　/　含定制礼盒','给 Olivia 的报价')}
   <label class="hs-input">每只单价（美元）<input id="shPrice" inputmode="decimal" maxlength="8" value="${H(price)}"></label>
   <div class="hs-prompt">运输安排</div>
   ${routes('carrier',seller?'seller':'buyer')}
   <p class="hs-note">${seller?'我方负责运输，运费包含在单价里。':risk}</p>
   ${actions(btn('ask','继续聊'),solid('manualcheck','核对报价','arrow'))}
   ${tools(drawer(),link('hint','问林姐','bulb'))}`);
 }
 function routes(key,value){
  return `<div class="hs-routes">${['seller','buyer'].map((id,i)=>`<button type="button" data-act="shift:${key}:${id}" aria-pressed="${id===value}">${ic(i?'box':'ship',19)} ${i?'客户自提':'我们包运'}</button>`).join('')}</div>`;
 }
 function offerSheet(g,p){
  const t=p.t,n=S.facts(g.run.events).offers+1;
  return scene('olivia','你的手停在发送键上。',n===1?'我只看这批。你写下来的条件，我就按这个去申请。':n===2?'这个价格我已经改过一回了。这次能定吗？':'我只剩最后一次报批的机会了。',
   `${heading('报价草稿　/　第 '+n+' 次',money(t.p,true)+' × 1,000 只')}
    ${quotes(Trade.terms(c,t),'条款')}${!t.fee?`<p class="hs-note">${risk}</p>`:''}
    <div class="hs-prompt">签出去，咱们能留下 $800 吗？</div>
    <div class="hs-guess">${['会亏损','保本至未达标','能达标'].map((v,i)=>`<button type="button" data-act="shift:estimate:${i}" aria-pressed="${p.estimate===v}">${['会亏','赚不到八百','够了'][i]}</button>`).join('')}</div>
    ${p.estimate?(p.trial?rows([['我方预计结余',money(Trade.calc(c,t).net),'sh-total']]):link('trial','偷偷按一下计算器','ledger')):'<p class="hs-note">先凭直觉选一个，发信前还能改。</p>'}
    ${actions(btn('edit','改条件'),p.estimate?solid('send','正式发给她','send'):'')}
    ${tools(drawer(),link('ask','再聊两句'))}`);
 }
 function eventText(e){
  if(e.type==='box')return '包装报价单 · 每只 $0.60，合计 $600。';
  if(e.help)return '林姐的提醒 · '+hintText(e.help);
  return `<b>我</b>　${H(e.text)}<br><b>Olivia</b>　${H(e.reply)}`;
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

 function manager(g,x){
  const intro=story.opening(x),d=x.deal,chosen=!!x.talk,ready=x.explain!==null;
  const aside=!chosen?intro.aside:ready?'她在便签背面记下一句话，塞给你。':'林姐把你的回信翻到背面，示意你接着说。';
  const say=ready?x.talk.replyToPlan:chosen?x.talk.reply:intro.text;
  const title=!chosen?(d?'订单已签':'订单搁置'):ready?'把这句话带走':'排练一次';
  let body=heading('林岚　/　经理办公室',title);
  if(!chosen){
   body+=`<div class="hs-receipt">${stampFor(x)}<div><b>${d?'结余 '+money(x.bill.net):'未签单'}</b><small>${d?Trade.terms(c,d.t):'本次没有发生收支'}</small></div></div>
    <div class="hs-prompt">你怎么跟她说？</div>
    ${intro.options.map(id=>choice('say:'+id,story.motives[id],'chat')).join('')}
    <details class="hs-free"><summary>${ic('edit',16)} 我想自己说</summary><textarea rows="2" id="shReason" maxlength="240" placeholder="林姐，我当时是这么想的……">${H(x.reason)}</textarea>${actions(solid('say:own','说给她听','chat'))}</details>`;
  }else if(!ready){
   body+=quotes(x.reason)+`<div class="hs-prompt">如果再给你一句话，你会怎么跟 Olivia 谈？</div>`+story.options(x).map(id=>choice('plan:'+id,story.plans[id][0],'mail')).join('');
  }else{
   body+=quotes(x.talk.line)+`<div class="hs-scrap"><small>林姐留下的便签</small><p>${H(story.questions[story.echo(x)])}</p></div>
   <p class="hs-note">你刚收好便签，就听见一声金属轻响。</p>`+actions(solid('leave','低头看怀表','history'));
  }
  return scene(ready&&x.points.review?'lin':'close',aside,say,body+tools(billLink(),link('thread','你们的原话','mail')));
 }
 function score(x){
  const p=x.points;
  return `<div class="sh-eval">${rows([['订单结余',p.profit+' / 30'],['客户感受',p.buyer+' / 25'],['主动核实',p.evidence+' / 25'],['复盘',x.explain===null?'待谈话':p.review+' / 20'],['本轮成绩',x.explain===null?'待完成':S.sum(x)+' / 100','sh-total']])}
  ${x.explain!==null?`<p>从 $10 包运改为同价自提，我方多留 $1,000，买方多付 $800。费用转移给了买家。</p>
  <p>从 $10.90 包运改为 $10 自提，运输总费用降了 $200。买家少付 $100，卖家多留 $100。</p>`:''}</div>`;
 }
 function power(g,x){
  const first=g.lines.length===1;
  return scene('watch',first?'红铅笔从地上弹回桌面，咖啡杯里的热气缩了回去。':'秒针又往回跳了一格。',first?'门已经关了。可你又听见林姐说，“我去续杯咖啡。”':'你又站在这五分钟的尽头。这一次，要让它过去吗？',
   `${heading('怀表　/　09:05 → 09:00','你可以倒回五分钟。')}
    <p>回去后，只有你记得刚才发生的事。已经签过的那张单子会留在另一条时间线上。</p>
    ${story.echo(x)?`<div class="hs-scrap"><small>你记住了一句话</small><p>${H(story.questions[story.echo(x)])}</p></div>`:''}
    ${!first?`<p class="hs-note">与第一单相比，${comparison(g.lines[0],x)}</p>`:''}
    ${choice('pick','发动回溯，再谈这笔生意','history')}
    ${choice('test','收起怀表，让时间继续','arrow')}
    ${tools(link('history:'+(g.lines.length-1),'看看这次的得失','ledger'))}`,'hs-magic');
 }
 function exam(g){
  const t=g.test,a=t.fields,previous=t.attempts.at(-1);
  const field=(id,name,sample='美元')=>`<label class="hs-input">${name}<input data-field="${id}" inputmode="decimal" maxlength="12" placeholder="${sample}" value="${H(a[id])}"></label>`;
  const part=t.part||'check';
  const speech=part==='check'?'隔壁门店也想订一千只。可我的车队刚把运费涨到 $1,100。如果每只十块，我们自己提，一共得付多少？':
   part==='price'?'这就贵了。换你们送呢？你能给我一个你们肯接、我也能批下来的包运价吗？':
   '你再跟我对一次。货款加运费，我一共付多少？你也看看自己那边，别为了我这单白忙活。';
  const goods='<p class="hs-note">1,000 只，每只成本 $8.50，礼盒 $0.60。我们包运 $1,000，她自提 $1,100。我方要留下 $800。</p>';
  let panel=heading('五分钟后　/　另一家门店',part==='check'?'车队临时加价了。':part==='price'?'你打算怎么改？':'最后对一次账');
  if(t.notice)panel+=`<p class="hs-note hs-error" role="status">${H(t.notice)}</p>`;
  if(part==='check')panel+=field('copy','按 $10 自提，她一共要付')+goods+actions(solid('count','告诉她','chat'));
  if(part==='price')panel+=routes('route',a.delivery||'')+field('price','你准备报的单价','美元 / 只')+goods+actions(solid('lock','拿给她看','arrow'));
  if(part==='audit')panel+=quotes('$'+a.price+' / 只　'+(a.delivery==='seller'?'我们包运':'她来提货'),'报价')+
   field('spend','她的总支出')+field('profit','我方结余')+goods+actions(btn('reprice','改报价'),solid('grade','发出最后一封信','send'));
  if(t.level)panel+=`<p class="hs-note">林姐　${t.level===1?'先看谁出运费，别把同一笔钱算两回。':'杯子和礼盒共 $9,100，把你这边要出的运输费和目标结余加上，再除以一千。'}</p>`;
  panel+=tools(link('testhint',t.level===1?'再问一句':'问林姐','bulb'),previous?link('look','回顾首单'):'')+'<small>看提示后可以重试。独立回完这通电话，才算过关。</small>';
  return scene('olivia','你刚把表收好，电话就响了。',speech,panel);
 }
 function finish(g,x){
  const t=g.test,first=g.lines[0];
  const caught=g.lines.some(line=>line.from&&line.from.index===0);
  const farewell=caught?'对了，那支笔还没掉，你的手怎么就伸过去了？':first.deal?'咖啡还热着。你喝什么？我请。':'刚才没签的那单，咱们回头再聊。先把这封发了。';
  return scene('lin','她把邮件抄送栏里的名字删掉了。','这封你自己署名。下回她再打来，直接转到你桌上。'+farewell,
   `${heading('第一章　/　咖啡还没凉','这回，客户找你。')}
    <div class="hs-receipt"><span class="chop sh-stamp">过关</span><div><b>$10.90 / 只 · 包运</b><small>公司留下 $800，客户比自提省了 $200。</small></div></div>
    ${rows([['首次判断 · 锁定',S.sum(first)+' 分 · '+(first.deal?money(S.net(first)):'未成交')],['最近一次重谈',g.lines.length>1?(S.sum(x)-S.sum(first)>0?'+':'')+(S.sum(x)-S.sum(first))+' 分 · '+signed(S.net(x)-S.net(first)):'未发动'],['来电 · 独立完成','第 '+t.attempts.length+' 次 · 最高提示 '+Math.max(...t.attempts.map(s=>s.level))+' 级']])}
    ${actions(btn('archive','看时间线','btn','history'),solid('export','带走记录','download'))}
    ${tools(btn('again','再玩一局','textlink','undo'),act('desk','自由练习','textlink','arrow'))}`);
 }

 function input(el){
  const g=state();
  if(el.id==='shiftText')g.run.draft=el.value;
  else if(el.id==='shReason')g.lines.at(-1).reason=el.value;
  else if(el.id==='shPrice')g.run.price=el.value;
  else if(el.dataset.field){
   g.test.fields[el.dataset.field]=el.value;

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
 async function review(g,topic){
  const r=g.run,text=topic?story.questions[topic]:r.draft.trim(),f=S.facts(r.events);
  if(f.offers>=3)return toast('她已经合上了报价夹。');
  if(!text)return toast('先写一句想对 Olivia 说的话。');
  const prior=f.last?.t||Trade.start(c);
  let ans=topic?{type:topic}:S.parse(text,r.events);
  if(ans.type==='blocked')return toast(ans.warn+' 也可以给她报价。');
  if(ans.type==='stop')return go('stop');
  if(aiOn&&ans.type==='other'){
   const ai=await speak('scan',packet(r,prior,text));
   if(ai?.intent==='ask')ans={type:'clarify'};
   if(ai?.intent==='offer')return go('manual');
  }
  if(ans.type==='offer'){
   r.pending={text,t:ans.t};return next();
  }
  const result=aiOn?await speak('respond',packet(r,prior,text,'chat')):null;
  r.events.push({type:ans.type,text,reply:intro(result)+story.reply(ans.type,r.events)});
  r.draft='';r.pending=null;r.screen='talk';r.started=true;r.choice??='memory';next();
 }
 async function send(g){
  const r=g.run,p=r.pending;
  if(!p?.estimate||S.facts(r.events).offers>=3)return;
  const data=packet(r,p.t,p.text,'offer');
  // Only the bundled build has local limits. Other builds use the existing server judge.
  const result=LOCAL_LIMITS?Trade.judge(c,p.t,LOCAL_LIMITS.cup):await api('respond',data);
  const voice=aiOn&&LOCAL_LIMITS?await speak('respond',data):result;
  S.quote(r,p,result,intro(voice));
  r.screen='talk';r.price=undefined;r.carrier=undefined;next();
 }

 const correspondence=events=>events.map(e=>`<p>${eventText(e)}${e.estimate?`<br>发送前判断　${H(e.estimate)}`:''}</p>`).join('')||'<p>你还没有回信。</p>';
 function history(x){
  return `${score(x)}${dual(x)}
  ${x.talk?`<h3>与林姐的谈话</h3><p>林岚　${H(x.talk.opening)}</p><p>我　${H(x.reason)}</p><p>林岚　${H(x.talk.reply)}</p>
  ${x.talk.line?`<p>我　${H(x.talk.line)}</p><p>林岚　${H(x.talk.replyToPlan)}</p>`:''}`:x.reason?`<p>我　${H(x.reason)}</p>`:''}
  <h3>来往记录</h3>${correspondence(x.events)}`;
 }
 function reverse(g,index){
  S.rewind(g,index);
  next();
  const reel=document.createElement('div');
  reel.className='hs-reel';
  reel.innerHTML=shiftWatch(5)+'<strong>时间回溯</strong><span>09:05　→　'+clock(index?Math.min(4,1+index):0)+'</span>';
  document.body.append(reel);
  setTimeout(()=>reel.remove(),matchMedia('(prefers-reduced-motion:reduce)').matches?150:1350);
 }
 function wrong(t,notice){
  t.attempts.push({fields:{...t.fields},ok:false,level:t.level,step:t.part||'check'});
  t.notice=notice;
 }
 function grade(g){
  const t=g.test,f=t.fields;
  const win=S.examine(g,f);
  t.part='check';t.notice='';
  if(!win){
   t.part='audit';t.fields={...f};t.level=t.attempts.at(-1).level;
   const p=Trade.price(f.price),seller=f.delivery==='seller';
   const bill=Trade.calc(c,{p,fee:seller,add:true});
   const amount=v=>Number(String(v).replace(/[$,，]/g,''));
   t.notice=amount(f.spend)!==((bill.income+(seller?0:S.change))/100)?'Olivia 摇了摇头。“我把货款和我这边的运费加起来，跟你报的不一样。”':
   amount(f.profit)!==bill.net/100?'林姐推过一张纸条。礼盒和我方出的运费，从货款里扣过了吗？':
   bill.net<c.goal?'林姐轻轻敲了下桌子。“这份没给我们留够八百。换个办法？”':'Olivia 指了指总额。“这比你们包运的参考方案还贵，批不下来。”';
  }else if(g.stage!=='done')t.notice='这次算对了。林姐收走便签。合上提示，自己再试一次。';
  next();
 }


 async function go(k,value){
  const g=state(),r=g.run,x=g.lines.at(-1),f=S.facts(r.events),t=g.test;
  switch(k){
   case 'guide':return open('咖啡还没凉',`<p>你在远航贸易上班的第一天。林姐去续杯咖啡，把一笔西雅图的生意交给了你。留住礼盒，给公司留下至少 $800。</p><p>可以点选台词，也可以自己写。查账和提问不限次数，客户只考虑三次正式报价。签单或放弃后，跟林姐聊一聊，再决定是否回到过去。</p><p>第一次结果单独存档。每次回溯都会生成新记录，人物只知道当前时间线里的事。最后独立回完一通变价电话就能过关。</p><p>本机自动保存。请使用虚构信息。</p>`,solid('rules','评分细则'));
   case 'rules':return open('评分细则',`<p>${weights}</p><p>每 $1,000 结余折合 30 分，封顶 30。客户感受按总支出分档，反复改价每次扣 3 分。未成交两项为零。</p><p>核查包装 5 分、问清提货费 15 分、核实追加采购 5 分。重复提问不扣分。</p><p>复盘按你和林姐最后排练的那句话记录。弄清实际费用、落实采购承诺、明确责任或说清双方得失可得 20 分，只确认能否自提得 10 分。自由发言保留原话，留给老师看。</p>`,act('close','回去','btn solid'));
   case 'inbox':return open('Olivia Bennett · 西雅图',`<p>${H(c.en)}</p><p>${H(c.zh)}</p><p>首批 1,000 只。林姐交代保留定制礼盒，首单至少留下 $800。</p>`);
   case 'thread':return open('往来记录',correspondence(g.stage==='mail'?r.events:x.events));
   case 'book':r.started=true;r.choice??='book';r.screen='book';return next();
   case 'ledger':return open('内部成本簿',ledger(r));
   case 'ask':r.started=true;r.choice??='ask';r.screen='talk';r.pending=null;return next();
   case 'agree':
    r.started=true;r.choice='agree';r.screen='talk';r.pending={text:'每只十美元，礼盒和运费都包在里面。',t:Trade.start(c)};return next();
   case 'box':{
    if(!f.box)r.events.push({type:'box'});
    if(modal.open){save();display(false);return go('ledger')}
    return next();
   }
   case 'hint':{
    const help=Math.min(2,f.help+1);
    if(help!==f.help)r.events.push({type:'hint',help});
    save();return open('林姐小声说',`<p>${hintText(help)}</p><p class="hint">提示已记录，不扣分。</p>`,(help===1?btn('hint','怎么问？'):'')+act('close','知道了','btn solid'));
   }
   case 'manual':r.screen='manual';return next();
   case 'carrier':r.carrier=value;return next();
   case 'manualcheck':{
    const p=Trade.price($('#shPrice').value),previous=f.last?.t??Trade.start(c);
    if(!p)throw Error('单价用美元填写，最多两位小数。');
    const proposed={p,fee:r.carrier?r.carrier==='seller':previous.fee,add:true};
    r.pending={t:proposed,text:'我方报价：'+Trade.terms(c,proposed)};return next();
   }
   case 'quick':return review(g,value);
   case 'review':return review(g);
   case 'estimate':r.pending.estimate=['会亏损','保本至未达标','能达标'][+value];return next('',false);
   case 'trial':r.pending.trial=true;return next('',false);
   case 'edit':
    r.price=Trade.decimal(r.pending.t.p);r.carrier=r.pending.t.fee?'seller':'buyer';r.pending=null;r.screen='manual';return next();
   case 'send':return send(g);
   case 'stop':return open('今天先谈到这里？','<p>这条时间线会留下未成交记录。你还可以跟林姐聊聊。</p>',act('close','继续谈','btn')+solid('quit','先不签了'));
   case 'deal':case 'quit':S.settle(g,k==='deal',now());return next();
   case 'say':story.say(x,value,$('#shReason')?.value||'');g.stage='manager';return next();
   case 'plan':story.plan(x,value);return next();
   case 'leave':g.stage='power';return next();
   case 'accounts':return open('两份账本',dual(x),'',true);
   case 'pick':{
    if(!x.events.some((e,i)=>i&&e.type==='offer'))return reverse(g,0);
    return open('回到哪一刻？',`<p>只保留这一刻之前查到的线索。原单留在时间线档案里。</p><div class="hs-pick">${btn('rewind:0','09:00　第一封未读来信','btn','mail')}${x.events.map((e,i)=>e.type==='offer'&&i?btn('rewind:'+i,'发出这句之前　'+H(e.text),'btn','history'):'').join('')}</div>`);
   }
   case 'rewind':return reverse(g,Number(value));
   case 'test':g.stage='test';return next();
   case 'testhint':t.level=Math.min(2,t.level+1);return next('',false);
   case 'look':t.level=Math.max(1,t.level);save();return open('首单复盘 · 记为辅助',history(x),'',true);
   case 'count':{
    const n=String(t.fields.copy??'').normalize('NFKC').trim().replace(/^\$|,(?=\d{3}\b)/g,'');
    if(!/^\d+(\.0{1,2})?$/.test(n))throw Error('告诉她一个整单金额。');
    if(+n*100!==c.initial*c.qty+S.change)wrong(t,'她把原始货款发了回来。“十块一只，一千只。再加上我的车费，你再算一遍？”');
    else{t.fields.copy=n;t.part='price';t.notice=''}
    return next();
   }
   case 'route':t.fields.delivery=value;return next('',false);
   case 'lock':
    if(!t.fields.delivery||!Trade.price(t.fields.price))throw Error('选好运输方式，填一个两位小数以内的单价。');
    t.part='audit';t.notice='';return next();
   case 'reprice':t.part='price';return next();
   case 'grade':return grade(g);
   case 'again':return open('再玩一局？','<p>原来的结果会留在时间线档案里。重新从早上九点开始，看看能不能选出另一种结局。</p>',act('close','取消','btn')+solid('restart','新的一天'));
   case 'restart':{
    if(g.stage!=='done')return;
    (g.finishedTests??=[]).push(g.test);
    g.test=S.start().test;g.stage='power';return reverse(g,0);
   }
   case 'history':return open('时间线 '+(+value+1),history(g.lines[value]),btn('archive','返回档案'),true);
   case 'archive':{
    const show=g.stage!=='mail'&&g.stage!=='test';
    const archive=show?timelines(g):'<p>当前正在独立作答，先前的账单暂时封存。</p>';
    return open('时间线档案',`${archive}<h3>变价来电</h3>${g.finishedTests?.length?'此前独立完成 '+g.finishedTests.length+' 次。':''}${g.test.attempts.map((a,i)=>`<p>第 ${i+1} 次　${a.ok?'正确':'需重算'}　提示 ${a.level} 级</p>`).join('')||'<p>尚未提交</p>'}`,show?solid('export','导出挑战答卷','download'):'');
   }
   case 'export':return download('重谈一单-入职挑战-'+db.student+'.json',JSON.stringify({format:'TradeReplay-Challenge-1',student:db.student,lines:g.lines,test:g.test,finishedTests:g.finishedTests||[]},null,2),'application/json');
  }
 }
 return {page,go,input};

}
