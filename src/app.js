'use strict';
const $=s=>document.querySelector(s),root=$('#root'),modal=$('#modal'),money=Trade.dollars;
const H=s=>String(s??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
const now=()=>new Date().toISOString();
const stamp=t=>new Date(t).toLocaleString('zh-CN',{month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false});
const signed=n=>(n>0?'+':'')+money(n);
const anon=()=>'S'+Math.random().toString(36).slice(2,7).toUpperCase();
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const fresh=(id='cup',turns=[],from='')=>({id,turns,from,time:now(),draft:'',accept:null});
const initial=()=>({run:fresh(),records:[],quizzes:[],student:anon(),translation:true,imports:[]});
const storage='tradereplay-demo-1';
let saved;try{saved=JSON.parse(localStorage.getItem(storage))}catch{}
let db=saved&&saved.run?Object.assign(initial(),saved):initial();
if(!Array.isArray(db.records))db.records=[];if(!Array.isArray(db.quizzes))db.quizzes=[];if(!Array.isArray(db.imports))db.imports=[];
let view=location.hash==='#practice'?'desk':'challenge',busy=false,aiOn=false,aiMode=LOCAL_LIMITS?'offline':'local',model='',pending=null,reviewId='',compareId=null,editState=null,toastTimer,storageOK=true;
const cloudBase=CLOUD_ORIGIN==='self'||location.hostname.endsWith('.vercel.app')?location.origin:
 location.origin==='https://hopper55.github.io'?CLOUD_ORIGIN:'';
const cloud=LOCAL_LIMITS&&location.protocol==='https:'&&cloudBase?createBuyerClient(cloudBase+'/api/trade'):null;
function disableCloud(){
 cloud.disconnect();aiOn=false;model='';
}
function useRules(msg){
 disableCloud();display(false);
 toast(msg+' 已切回规则模式。');
}
const cse=()=>CASES[db.run.id];
const last=()=>db.run.turns.at(-1);
const getRecord=id=>db.records.find(r=>r.uid===id);
const baselineTerms=()=>{const t=last()?.t;return Trade.check(t)?t:Trade.start(cse())};
const act=(key,label,cls='',ico='',title='')=>`<button type="button" class="${cls}" data-act="${key}" ${title?`title="${H(title)}" aria-label="${H(title)}"`:''}>${ico?ic(ico):''}${label}</button>`;
function toast(s){const el=$('#toast');el.textContent=s;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),3900)}
function save(){try{localStorage.setItem(storage,JSON.stringify(db))}catch{if(storageOK)toast('此浏览器无法保存，请在关闭页面前导出记录。');storageOK=false}}
function display(scroll=true){
 const lastPage=$('main')?.dataset.view;
 const prior=Array.from(document.querySelectorAll('.lrow strong'),el=>el.textContent);
 const lastStamp=$('.steps .chop')?.textContent;
 const page=view==='challenge'?shiftUI.page():view==='review'?reviewPage():view==='records'?records():view==='class'?classroom():desk();
 root.innerHTML=top()+`<main data-view="${view}" class="wrap${lastPage!==view?' enter':''}">${page}</main>`;
 if(lastStamp!==$('.steps .chop')?.textContent)$('.steps .chop')?.classList.add('land');
 if(prior.length)document.querySelectorAll('.lrow strong').forEach((el,i)=>{
  if(prior[i]!==el.textContent)el.classList.add('tick');
 });
 if(scroll){
  if(view==='desk'&&pending)$('#reply')?.scrollIntoView({block:'start'});
  else window.scrollTo(0,0);
 }
}

function computeAccept(c,turns){
 let acc=null;
 turns.forEach((x,i)=>{
  if(x.intent==='offer'){
   if(x.kind==='ok'&&Trade.check(x.t))acc={t:{...x.t},index:i,spend:Number.isFinite(x.spend)?x.spend:undefined,other:Number.isFinite(x.other)?x.other:undefined};
   else acc=null;
  }
 });
 return acc;
}
function acceptOf(run){
 if(!run)return null;
 if(run.accept&&run.accept.t&&Trade.check(run.accept.t))return run.accept;
 const a=computeAccept(CASES[run.id],run.turns||[]);
 if(a)return a;
 if((run.turns||[]).at(-1)?.kind==='ok'){const x=run.turns.at(-1);return {t:Trade.check(x.t)?x.t:Trade.start(CASES[run.id]),index:run.turns.length-1,spend:x.spend,other:x.other}}
 return null;
}
const stateTerms=()=>pending?.type==='offer'?pending.terms:baselineTerms();
const recTerms=r=>Trade.check(r.accept?.t)?r.accept.t:Trade.check(r.t)?r.t:(computeAccept(CASES[r.id],r.turns||[])?.t||Trade.start(CASES[r.id]));
const roundNo=r=>{const same=db.records.filter(x=>x.id===r.id&&x.student===r.student).slice().sort((a,b)=>Date.parse(a.end)-Date.parse(b.end));return Math.max(1,same.findIndex(x=>x.uid===r.uid)+1)};
function goalStatus(bill,c){const diff=bill.net-c.goal;if(diff>=0)return{ok:true,label:diff===0?'刚好达标':'达标 · 多 '+money(diff),short:diff===0?'刚好达标':'已达目标'};if(bill.net<0)return{ok:false,label:'预计亏损 '+money(-bill.net),short:'距目标还差 '+money(-diff)};return{ok:false,label:'距目标还差 '+money(-diff),short:'距目标还差 '+money(-diff)}}
function finalOfferTurn(r){for(let i=(r.turns||[]).length-1;i>=0;i--)if(r.turns[i].intent==='offer')return r.turns[i];return null}
function modeInfo(){
 if(cloud)return aiOn?{cls:'live',label:'AI 买家 · DeepSeek',title:'查看共享额度或切回规则模式'}:{cls:'',label:'开启 AI 买家',title:'输入课堂体验码启用 DeepSeek，默认使用本地规则'};
 if(LOCAL_LIMITS)return{cls:'off',label:'规则版 · 离线演练',title:'离线单文件：只使用内置规则，不调用大模型'};
 if(aiMode==='cloud')return aiOn?{cls:'live',label:'AI 买家 · DeepSeek 在线',title:'线上 AI 模式：模型只管理解与措辞，金额与成交由服务端规则执行'}:{cls:'warn',label:'规则版 · 模型未配置',title:'线上服务未配置 DEEPSEEK_API_KEY，当前使用规则回复'};
 return aiOn?{cls:'live',label:'DeepSeek · 本机已连接',title:'本机模式：已连接 DeepSeek，密钥仅保存在本机服务内存'}:{cls:'',label:'规则版 · 本机模式',title:'本机模式：可点击填写自己的 DeepSeek Key'};
}

/* ---------- top / modals ---------- */
function top(){
 const m=modeInfo(),navKey=view==='review'?'records':view;
 return `<header class="top"><div class="top-in">
  <button type="button" class="brand" data-act="desk" aria-label="重谈一单 谈判台"><span class="seal" aria-hidden="true">重</span><span><b>重谈一单</b><small>TRADEREPLAY</small></span></button>
  <nav aria-label="主导航">${[['challenge','入职挑战'],['desk','自由练习'],['records','复盘记录'],['class','课堂工具']].map(([a,b])=>`<button type="button" data-act="${a}" class="${navKey===a?'on':''}"${navKey===a?' aria-current="page"':''}>${b}</button>`).join('')}</nav>
  <div class="top-right"><button type="button" class="mode ${m.cls}" data-act="setup" title="${H(m.title)}"><i></i>${m.label}</button>${act('help','','iconbtn','help','使用指南')}</div>
 </div></header>`;
}
function open(title,body,foot='',wide=false){
 editState=editState||null;
 modal.className=wide?'wide':'';
 modal.setAttribute('aria-labelledby','mtitle');
 modal.innerHTML=`<header class="modal-head" tabindex="-1"><h2 id="mtitle">${title}</h2>${act('close','','iconbtn dialog-close','close','关闭')}</header><div class="dialogbody">${body}</div>${foot?`<footer>${foot}</footer>`:''}`;
 if(!modal.open)modal.showModal();modal.scrollTop=0;
 const first=modal.querySelector('.dialogbody input:not([type=hidden]):not([disabled]),.dialogbody select,.dialogbody textarea')||modal.querySelector('.modal-head');
 setTimeout(()=>first?.focus({preventScroll:true}),0);
}
function close(){if(modal.open)modal.close();modal.innerHTML='';editState=null}
async function api(name,data){
 const res=await fetch('/api/'+name,data?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),signal:AbortSignal.timeout(24000)}:{cache:'no-store'});
 const r=await res.json();if(!res.ok)throw Error(r.error||'服务请求失败');return r;
}

/* ---------- desk ---------- */
function letterCard(c){
 return `<article class="letter">
  <div class="letter-head">
   <div class="who">
    <div class="letter-id">${ic('mail',17)} 买家来信 <span>INQUIRY / 01</span></div>
    <h2 lang="en">${c.name}</h2>
    <div class="byline">${c.company} · 采购经理<span>${c.country}${c.destination}</span></div>
   </div>
   ${postmark(c)}
  </div>
  <div class="letter-body">
   <p class="en-text" lang="en">${c.letterHtml}</p>
   ${db.translation?`<p class="zh-text"><b>译文</b>${H(c.zh)}</p>`:''}
  </div>
  <div class="letter-foot"><span>发信前核对条件，未确认的意向不计入本单。</span>${act('info','查看条款背景','textlink')}</div>
 </article>`;
}
function turnsHtml(c,r,canReplay=false,rid=''){
 if(!r.turns.length)return '';
 return `<div class="turns" aria-live="polite">${r.turns.map((x,i)=>{
  const isOffer=x.intent==='offer';
  const term=isOffer?`<span class="terms-inline">${H(Trade.terms(c,Trade.check(x.t)?x.t:Trade.start(c)))}</span>`:'';
  const intro=x.intro?.en?H(x.intro.en)+' ':'',introZh=x.intro?.zh?H(x.intro.zh)+' ':'';
  return `<div class="turn">
   <div class="turn-out">
    <div class="turn-label"><span>你的${isOffer?'报价':'回复'}</span>${term}${canReplay&&isOffer?`<button type="button" class="textlink" data-act="rewind:${rid}:${i}">从这句重谈</button>`:''}</div>
    <div class="out-bubble">${H(x.text)}</div>
   </div>
   <div class="turn-in">
    <div class="turn-label"><span>${c.name} · 买家回复</span>${x.via==='DeepSeek'?'<span class="src-tag ai">DeepSeek 措辞</span>':x.fallback?'<span class="src-tag">规则兜底</span>':''}${x.kind==='ok'?'<span class="src-tag ok">已接受条款</span>':''}</div>
    <div class="in-bubble"><div class="en" lang="en">${intro}${H(x.en)}</div>${db.translation?`<div class="zh">${introZh}${H(x.zh)}</div>`:''}</div>
   </div>
  </div>`;
 }).join('')}</div>`;
}
function ledger(c,t,note){
 const bill=Trade.calc(c,t),g=goalStatus(bill,c),orig=Trade.calc(c,Trade.original(c));
 return `<div class="lhead">
  <div><div class="letter-id">${ic('ledger',17)} 订单账本 <span>LEDGER</span></div><h2>${note}</h2></div>
  <span class="usd">USD</span>
 </div>
 <div class="lrows">
  <div class="lrow"><span>采购数量</span><strong>${c.qty.toLocaleString('en-US')} ${c.unit}</strong></div>
  <div class="lrow"><span>销售额<em>@ ${money(t.p,true)} / ${c.unit}</em></span><strong>${money(bill.income)}</strong></div>
  <div class="lrow"><span>基础成本<em>@ ${money(c.base,true)} / ${c.unit}</em></span><strong>${money(-bill.base)}</strong></div>
  <div class="lrow sub"><span><i>1</i>${t.add?c.add:c.basic}<em>${t.add?`@ ${money(c.extra,true)} / ${c.unit}`:'未包含，不计'}</em></span><strong>${money(-bill.extra)}</strong></div>
  <div class="lrow sub"><span><i>2</i>${c.feeName}<em>${t.fee?(c.id==='cup'?'卖方承担':'7 天加急'):(c.id==='cup'?'买方自提':'21 天常规')}</em></span><strong>${money(-bill.fee)}</strong></div>
  <div class="lrow total"><span>预计订单结余</span><strong class="${bill.net<0?'neg':bill.net>=c.goal?'pos':''}${money(bill.net).length>8?' long':''}">${money(bill.net)}</strong></div>
 </div>
 <div class="lgoal ${g.ok?'':'miss'}"><b>目标结余 <span>≥ ${money(c.goal)}</span></b><span class="hit">${g.ok?g.label:g.short}${g.ok?'':penCircle}</span></div>
 <div class="lfoot">
  <div><span>原方案 · ${c.orig}</span><b>结余 ${money(orig.net)}</b></div>
  <div><span>当前条款 · 每${c.unit}单价</span><b>保本 ${money(bill.min,true)}　达标 ${money(bill.target,true)}</b></div>
 </div>`;
}
function parseCard(c,p){
 const bill=Trade.calc(c,p.terms),g=goalStatus(bill,c);
 const src=p.via==='DeepSeek'?'DeepSeek 读单 + 规则核对':(p.via==='规则回退'||p.via==='规则')?'本地规则识别':'人工核对';
 const feeLabel=c.id==='cup'?'运费承担':'交付时间';
 const status=!g.ok?g.label:(g.label==='刚好达标'?'刚好达标':g.label);
 return `<section class="reply card pending" id="reply" aria-live="polite">
  <div class="rhead"><span class="kicker">待确认回复</span><span class="src-chip">${src}</span></div>
  <div class="parse">
   <div class="phead"><b>${ic('check',16)} 已识别为报价，请核对三项条款</b><small>${p.needsConfirm?'把握一般，请重点核对':'发送前可逐项修改'}</small></div>
   <blockquote class="quoted">${H(p.text)}</blockquote>
   <div class="clauses">
    <div class="clause"><small>单价 / ${c.unit}</small><b><span class="amount">${money(p.terms.p,true)}</span><em>USD</em></b></div>
    <div class="clause"><small>定制要求</small><b>${p.terms.add?c.add:c.basic}</b></div>
    <div class="clause"><small>${feeLabel}</small><b>${p.terms.fee?c.yes:c.noFee}</b></div>
   </div>
   <div class="project ${g.ok?'good':'bad'}">
    <span>按待发送条款预计订单结余</span>
    <b class="${bill.net<0?'neg':g.ok?'pos':'warn'}">${money(bill.net)}</b>
    <em>${g.ok?'达到目标':'未达目标'} · ${g.ok&&g.label!=='刚好达标'?g.label:g.ok?'刚好达标':g.short}</em>
   </div>
   ${p.warn?`<p class="parse-warn">${ic('bulb',15)} ${H(p.warn)}</p>`:''}
   <p class="parse-note">发送即视为正式报价。<b>买家同意后，还需你再次确认才会成交并结算。</b></p>
   <div class="parse-acts">${act('sendpending','确认发送报价','btn solid','send')}${act('editpending','修改条款','btn','edit')}${act('asChat','仅作沟通','btn ghost')}${act('cancelpending','返回修改','btn ghost')}</div>
  </div>
 </section>`;
}
function blockCard(c,p){
 const out=p.subtype==='outOfScope';
 const src=p.via==='DeepSeek'?'DeepSeek 读单':(p.via==='规则回退'?'规则兜底识别':'本地规则识别');
 return `<section class="reply card pending block ${out?'scope':'clarify'}" id="reply" aria-live="polite">
  <div class="rhead"><span class="kicker">${out?'题设外条件':'没有把握'}</span><span class="src-chip">${src}</span></div>
  <div class="parse">
   <div class="phead"><b>${out?'这句话不在本题规则内':'没太读懂你的回复'}</b><small>系统没有发送这句话</small></div>
   <blockquote class="quoted">${H(p.text)}</blockquote>
   <p class="parse-warn">${H(p.warn||'')}</p>
   ${out?`<p class="parse-note">本题只支持单价、定制项与${c.id==='cup'?'运费承担方':'交期'}。模型只负责理解与措辞，金额和成交由规则执行；遇到不支持的条款，系统宁可停下来让你核对，也不会默默按别的条件算账。</p>`:`<p class="parse-note">可以返回修改、换一种更明确的说法，或直接用“自主报价”手动选择条款。如果只是想和买家聊聊，就选“仅作沟通”。</p>`}
   <div class="parse-acts">${act('cancelpending','返回修改','btn solid')}${out?act('manual','改为自主报价','btn','edit'):act('asChat','仅作沟通','btn')}${!out?act('manual','自主报价','btn ghost','edit'):''}</div>
  </div>
 </section>`;
}
function replyPanel(c){
 const acc=acceptOf(db.run);
 const banner=acc&&!pending?`<div class="approve">${ic('check',18)}<div><b>买家已接受这个方案</b><span>${H(Trade.terms(c,acc.t))}。核对后确认成交，生成结算单；原记录会保留。</span></div>${act('deal','确认成交','btn solid')}</div>`:'';
 if(pending?.type==='offer')return banner+parseCard(c,pending);
 if(pending?.type==='block')return banner+blockCard(c,pending);
 return banner+`<section class="reply card" id="reply">
  <div class="rhead"><span>${ic('edit',17)} 回复买家 <small>中文或英文均可</small></span><div class="rhead-acts">${act('translate',db.translation?'收起译文':'显示译文','textlink')}${act('stop','结束谈判','textlink dark')}</div></div>
  <div class="draftbox">
   <textarea id="draft" rows="2" maxlength="600" aria-label="回复买家" placeholder="在这里写下你的回复…">${H(db.run.draft)}</textarea>
   <div class="reply-foot">
    <div class="reply-help">${act('hint','需要提示？','btn ghost','bulb')}${act('manual','自主报价','btn ghost','edit')}</div>
    <span class="tip">Enter 发送 · Shift + Enter 换行</span>
    <button type="button" class="send btn solid" data-act="send">${ic('send',17)}核对并发送</button>
   </div>
  </div>
 </section>`;
}
function desk(){
 const c=cse(),r=db.run,acc=acceptOf(r),count=db.records.filter(x=>x.id===c.id&&x.student===db.student).length+1;
 const note=pending?.type==='offer'?'按待发送条款试算':acc?'按买家已接受条款':'按当前条款试算';
 const hasTalk=r.turns.length>0;
 return `<section class="desk-title">
  <div><h1>${c.headline.replace('<br>','')}</h1><p>${c.subline}</p></div>
  ${flow(acc?1:0)}
 </section>
 <div class="order-sheet">
  <div class="manifest">
   <span class="ref">NO. ${c.sku}</span>
   <span class="case-title">案例 ${c.no}　${c.title}</span>
   <span class="route">${ic('ship',18)} 上海 ${ic('arrow',16)} ${c.country}${c.destination}</span>
   <span class="qty">${ic('box',17)} ${c.qty.toLocaleString('en-US')} ${c.unit}</span>
   <div class="case-tools">${(r.turns.length||r.draft)?act('reset','重新开始本次谈判','textlink','reset'):''}${act('switch','切换案例','textlink','switch')}</div>
  </div>
  <div class="desk-grid">
   <div class="inbox">
    ${letterCard(c)}
    ${hasTalk?`<section class="talk"><div class="talk-head"><span class="kicker">往来记录</span><span>第 ${count} 次谈判 · ${r.turns.length} 轮</span></div>${turnsHtml(c,r)}</section>`:''}
   </div>
   <aside class="ledger" aria-label="订单账本"><div class="ledger-page">${ledger(c,stateTerms(),note)}</div></aside>
   <div class="compose">${replyPanel(c)}</div>
  </div>
 </div>
 <div class="desk-foot">${ic('bulb',17)}<span><b>本单核算说明　</b>${H(c.basicInfo)}</span></div>`;
}

/* ---------- review ---------- */
function termGrid(c,terms,compare){
 const ch=(k)=>compare&&compare[k]!==terms[k]?' changed':'';
 return `<div class="terms">
  <div class="term${ch('p')}"><small>单价 / ${c.unit}</small><b><span class="amount">${money(terms.p,true)}</span></b></div>
  <div class="term${ch('add')}"><small>定制要求</small><b>${terms.add?c.add:c.basic}</b></div>
  <div class="term${ch('fee')}"><small>${c.id==='cup'?'运费承担':'交付时间'}</small><b>${terms.fee?c.yes:c.noFee}</b></div>
 </div>`;
}
function roundCard(c,opt){
 const {terms,bill,rec=null,virtual=false,side='left',compareTerms=null,compareBill=null}=opt,origCalc=Trade.calc(c,Trade.original(c));
 const win=rec?!!rec.win:true;
 const label=virtual?'原方案 · 初始条件':`ROUND ${String(roundNo(rec)).padStart(2,'0')} · ${rec.win?'成交':'未成交'}`;
 const title=virtual?'卖方原始报价':(rec.win?(rec.from?'重谈一单':'首谈成交'):'未成交');
 const when=rec?`${stamp(rec.end)} · 编号 ${H(rec.student)} · ${rec.turns.length} 轮`:'尚未加入买家要求 · 未计入成交记录';
 const tone=side==='right'&&bill&&compareBill&&bill.net<compareBill.net?' r2-bad':'';
 let result='';
 if(bill){
  const cls=bill.net<0?'neg':bill.net>=c.goal?'pos':'warn';
  const g=goalStatus(bill,c);
  result=`<div class="rresult"><small>订单结余</small><b class="${cls}">${money(bill.net)}</b><span class="badge">${g.ok?(g.label==='刚好达标'?'刚好达标':'达到目标 · 多 '+money(bill.net-c.goal)):g.label}</span></div>`;
 }else result=`<div class="rresult"><small>本次结果</small><b class="muted">未成交</b><span class="badge">不计入结余</span></div>`;
 let quotes='';
 if(virtual){
  quotes=`<div class="quotes"><div class="q"><div class="qhead"><span>卖方原始报价</span></div><p>${H(Trade.terms(c,terms))}。这是卖方收到买家新增要求前的方案，按此计算结余 ${money(bill.net)}。</p></div></div>`;
 }else{
  const off=finalOfferTurn(rec),tail=rec.turns.length?rec.turns.at(-1):null,qt=off||tail;
  if(qt){
   const idx=rec.turns.indexOf(qt),intro=qt.intro?.en?H(qt.intro.en)+' ':'',introZh=qt.intro?.zh?H(qt.intro.zh)+' ':'';
   quotes=`<div class="quotes">
    <div class="q"><div class="qhead"><span>${qt.intent==='offer'?'你的报价':'你的回复'}</span>${qt.intent==='offer'?`<button type="button" class="textlink" data-act="rewind:${rec.uid}:${idx}">从这句重谈</button>`:''}</div><p>${H(qt.text)}</p></div>
    <div class="q incoming"><div class="qhead"><span>买家回复</span></div><p lang="en">${intro}${H(qt.en)}</p>${db.translation?`<p class="q-zh">${introZh}${H(qt.zh)}</p>`:''}</div>
   </div>`;
  }else quotes=`<div class="quotes"><div class="q"><div class="qhead"><span>本次谈判</span></div><p>没有发出报价就结束了谈判。</p></div></div>`;
 }
 let foot='';
 if(!win)foot=`<b>未成交：</b>${H(rec.why||'谈判结束时没有形成双方确认的订单，不计入结余。')}`;
 else if(virtual)foot=`<b>原方案：</b>${H(c.orig)}；单价 ${money(terms.p,true)}，结余 ${money(bill.net)}。`;
 else{const diff=bill.net-origCalc.net;foot=`<b>较原方案：</b>${diff<0?'少':'多'} ${money(Math.abs(diff))}。按本单条款：${H(Trade.terms(c,terms))}。`}
 const ledgerRows=bill?`<div class="ledger2">
   <div class="lr"><span>销售额</span><strong>${money(bill.income)}</strong></div>
   <div class="lr"><span>基础成本<em>@ ${money(c.base,true)} / ${c.unit}</em></span><strong>${money(-bill.base)}</strong></div>
   <div class="lr"><span>${terms.add?c.add:c.basic}<em>${terms.add?`${money(c.extra,true)} / ${c.unit}`:'未包含'}</em></span><strong>${money(-bill.extra)}</strong></div>
   <div class="lr"><span>${c.feeName}<em>${terms.fee?(c.id==='cup'?'卖方承担':'7 天加急'):(c.id==='cup'?'买方自提':'21 天常规')}</em></span><strong>${money(-bill.fee)}</strong></div>
   <div class="lr sum"><span>订单结余</span><strong class="${bill.net<0?'neg':bill.net>0?'pos':''}">${money(bill.net)}</strong></div>
  </div>`:`<div class="ledger2"><div class="lr sum"><span>订单结余</span><strong class="muted">未成交</strong></div></div>`;
 return `<article class="round ${side==='right'?'r2':'r1'}${tone}">
  <div class="rhead">
   <div><div class="no">${label}</div><h2>${title}</h2><div class="when">${when}</div></div>
   ${result}
  </div>
  ${quotes}
  ${termGrid(c,terms,compareTerms)}
  ${ledgerRows}
  <div class="rfoot">${foot}</div>
 </article>`;
}
function diffBand(c,leftTerms,leftBill,p,rightRec,rTerms,rBill,step,both){
 if(!rBill){
  return `<section class="diff"><div><div class="kicker">差在哪里</div><h2>这一次，没有成交。</h2></div><div class="under"><span><b>说明：</b>未成交的谈判不计入订单结余。可以回到任意一句重新谈，或换一个报价再试。</span></div></section>`;
 }
 let parts=[],under='';
 if(both){
  const ap=acceptOf(p),ar=acceptOf(rightRec);
  const pSpend=ap?.spend,rSpend=ar?.spend,pOther=ap?.other,rOther=ar?.other;
  if([pSpend,rSpend,pOther,rOther].every(Number.isFinite)){
   const buyerDelta=rSpend-pSpend,extraDelta=rBill.extra-leftBill.extra;
   const transP=leftBill.fee+pOther,transR=rBill.fee+rOther,saved=transP-transR;
   parts.push({label:buyerDelta>=0?'买家多付（含自付运费）':'买家少付（含自付运费）',value:buyerDelta});
   parts.push({label:c.id==='cup'?(saved>=0?'双方运输成本节省':'双方运输成本增加'):(saved>=0?'整单加急费节省':'整单加急费增加'),value:saved});
   if(extraDelta!==0)parts.push({label:extraDelta>0?'定制成本增加':'定制成本减少',value:-extraDelta});
   const sum=parts.reduce((s,x)=>s+x.value,0);
   under=`<span><b>买家视角：</b>总支出（货款及自付运费）从 ${money(pSpend)} 变为 ${money(rSpend)}。</span><span><b>双方视角：</b>${c.id==='cup'?'运输总成本':'整单加急费'}从 ${money(transP)} 变为 ${money(transR)}；${c.add}成本从 ${money(leftBill.extra)} 变为 ${money(rBill.extra)}。${sum===step?'':'<span class="sr-note">（分项按已存四舍五入显示）</span>'}</span>`;
  }else{
   parts.push({label:'两轮结余变化',value:step});
   under=`<span><b>对照口径：</b>按两轮已确认条款的完整账本逐项相减。本轮未保存买家自付运费明细，因此不拆分运输成本。</span>`;
  }
 }else{
  // Right column vs. the buyer's original offer: break the gap into unit price, add-on and logistics.
  const origT=Trade.original(c),origB=Trade.calc(c,origT);
  const priceDelta=(rTerms.p-origT.p)*c.qty,addDelta=-(rBill.extra-origB.extra),feeDelta=-(rBill.fee-origB.fee);
  if(priceDelta)parts.push({label:`单价 ${money(origT.p,true)} → ${money(rTerms.p,true)}`,value:priceDelta});
  if(addDelta)parts.push({label:rTerms.add?`加上${c.add}`:`去掉${c.add}（省下）`,value:addDelta});
  if(feeDelta)parts.push({label:rTerms.fee?(c.id==='cup'?'卖方承担整单运费':'改为 7 天加急'):(c.id==='cup'?'改由买方自提（省下运费）':'改回 21 天常规（省下加急费）'),value:feeDelta});
  if(!parts.length||parts.reduce((s,x)=>s+x.value,0)!==step)parts.splice(0,parts.length,{label:'较原方案的差额',value:step});
  under=`<span><b>对照口径：</b>左列按卖方原始报价计算，右列按本次确认的条款计算；每一笔都是整单影响。</span><span><b>提示：</b>${H(Trade.terms(c,rTerms))}。</span>`;
 }
 const good=step>0,bad=step<0;
 const heading=good?`${money(step)} 的差额，<br>来自条款，不是运气。`:bad?`少掉的 ${money(Math.abs(step))}，<br>藏在刚才答应的条件里。`:`两次结果相同，<br>差别在条款结构。`;
 return `<section class="diff" aria-label="差额构成">
  <div class="diff-lead"><div class="kicker">差在哪里</div><h2>${heading}</h2></div>
  <div class="formula">${parts.map((x,i)=>`${i?'<span class="op" aria-hidden="true">+</span>':''}<div class="part"><small>${x.label}</small><b class="${x.value<0?'down':''}">${signed(x.value)}</b></div>`).join('')}<span class="op" aria-hidden="true">=</span><div class="part total"><small>${p?'结余变化':'较原方案差额'}</small><b class="${step<0?'down':''}">${signed(step)}</b></div></div>
  <div class="under">${under}</div>
 </section>`;
}
function reviewPage(){
 const r=getRecord(reviewId);
 if(!r){view='records';return records()}
 const c=CASES[r.id],others=db.records.filter(x=>x.uid!==r.uid&&x.id===r.id&&x.student===r.student&&x.win);
 let p=null;
 if(compareId===null||compareId===undefined){if(r.from)p=others.find(x=>x.uid===r.from)||null;if(!p){const idx=db.records.indexOf(r);p=others.find(x=>db.records.indexOf(x)>idx)||null}}
 else if(compareId)p=others.find(x=>x.uid===compareId)||null;
 const origTerms=Trade.original(c),origBill=Trade.calc(c,origTerms),leftTerms=p?recTerms(p):origTerms,leftBill=p?p.bill:origBill;
 const rightTerms=recTerms(r),rightBill=r.bill,both=!!(p&&leftBill&&rightBill);
 const step=rightBill?rightBill.net-leftBill.net:null;
 const diffLabel=p?'两轮结余差额':'较原方案差额';
 const stampInfo=rightBill?`<div class="diffstamp ${step<0?'neg':step>0?'pos':''}"><small>${diffLabel}</small><b>${signed(step)}</b></div>`:`<div class="diffstamp neg"><small>本次结果</small><b>未成交</b></div>`;
 const title=both?(step>=0?'同一封信，换一种谈法。':'同一封信，为什么结果更差？'):(rightBill?'这一单，和原方案差在哪？':'这一次，没有成交。');
 const intro=both?'对照两轮的原话、条款与账单，看看差额从哪里来。':(rightBill?'对比卖方原始报价和你的成交结果，看看哪些条款改变了结余。':'谈判没有形成双方确认的订单，不会计入结余。可以回到关键的一句重新谈。');
 const rcLeft=roundCard(c,{terms:leftTerms,bill:leftBill,rec:p,virtual:!p,side:'left'});
 const rcRight=roundCard(c,{terms:rightTerms,bill:rightBill,rec:r,side:'right',compareTerms:p?leftTerms:origTerms,compareBill:leftBill});
 const selectOpts=`<option value="" ${p?'':'selected'}>卖方原始报价 · ${money(origBill.net)}</option>${others.map(x=>`<option value="${x.uid}" ${p&&p.uid===x.uid?'selected':''}>第 ${roundNo(x)} 轮 · ${stamp(x.end)} · ${money(x.bill.net)}</option>`).join('')}`;
 return `<section class="hero review-hero">
  <div class="hero-main"><div class="crumb"><span class="tag brick">复盘 · ${both?`第 ${roundNo(p)} → 第 ${roundNo(r)} 轮`:rightBill?'成交':'未成交'}</span><span>${c.title}</span><span class="sep">·</span><span>编号 ${H(r.student)}</span></div><h1>${title}</h1><p>${intro}</p></div>
  <div class="hero-side">${flow(2)}${stampInfo}</div>
 </section>
 <div class="review-tools">
  <div>${act('records','全部记录','btn ghost','back')}</div>
  <div class="right"><label class="compare-label">对照<select id="compare" data-id="${r.uid}" aria-label="对照记录">${selectOpts}</select></label>${act('export:'+r.uid,'导出本轮记录','btn','download')}</div>
 </div>
 <section class="rounds">${rcLeft}${rcRight}</section>
 ${diffBand(c,leftTerms,leftBill,p,r,rightTerms,rightBill,step,both)}
 <section class="after">
  <div class="note-card"><label for="note">这一轮，你学到了什么？· 复盘笔记（自动保存）</label><textarea id="note" data-id="${r.uid}" maxlength="420" placeholder="哪一句改变了结余？下次你会先问什么？">${H(r.note||'')}</textarea><small>笔记只保存在当前浏览器；教师可在课堂视图查看匿名记录。</small></div>
  <div class="next"><div><div class="kicker">下一步</div>${c.id==='cup'?`<h3>换一道新题：帆布袋要不要加急？</h3><p>同样先找新增成本、算清盈亏，再给买家一份可行还盘。这次不看提示。</p>`:`<h3>回到保温杯，再谈一次</h3><p>把“先问清条件、再算账”的方法用到另一笔订单里。</p>`}</div>
   <div class="btns">${c.id==='cup'?act('quiz','开始独立练习','btn solid','edit'):act('desk','返回谈判台','btn solid','arrow')}${act('rewind:'+r.uid+':0','重谈这一单','btn','undo')}${c.id==='cup'?act('desk','返回谈判台','btn ghost'):act('switch','切换案例','btn ghost','switch')}</div>
  </div>
 </section>
 <details class="fulltalk card"><summary>完整对话与逐句重谈（${r.turns.length} 轮）</summary>${r.turns.length?turnsHtml(c,r,true,r.uid):'<p class="hint">本次没有对话记录。</p>'}</details>`;
}

/* ---------- records / classroom ---------- */
function records(){
 const rows=db.records,won=rows.filter(r=>r.win),gain=won.filter(r=>r.bill.net>=CASES[r.id].goal);
 return `<section class="record-head">
  <div><div class="folio">TRADE REPLAY　/　RECORDS</div><h1>复盘记录</h1></div>
  <dl class="totals"><div><dt>累计谈判</dt><dd>${rows.length}</dd></div><div><dt>已成交</dt><dd>${won.length}</dd></div><div><dt>达到目标</dt><dd>${gain.length}</dd></div></dl>
 </section>
  ${db.shifts?.['student:'+db.student]?.lines?.length?`<div class="list-tools"><span>入职挑战 · ${db.shifts['student:'+db.student].lines.length} 条时间线已留档</span><div>${act('shift:archive','时间线档案','textlink','history')}${act('challenge','回到挑战','btn solid','arrow')}</div></div>`:''}
 ${rows.length?`<div class="list-tools"><span>同一编号与案例可对照账单和原话。从任意一句重谈，原记录会保留。</span><div>${act('export','导出全部 CSV','textlink','download')}${act('desk','开始新谈判','btn solid','arrow')}</div></div>
 <div class="rec-list">${rows.map(r=>{
  const c=CASES[r.id],t=recTerms(r),g=r.win?goalStatus(r.bill,c):null;
  return `<article class="rec-entry">
   <div class="rec-main">
    <div class="rec-meta">案例 ${c.no}　/　${stamp(r.end)}　/　编号 ${H(r.student)}　/　${r.turns.length} 轮</div>
    <h2>${c.title}${r.from?'<small>重谈</small>':''}${r.note?.trim()?'<span class="chop noted" title="已保存复盘笔记">已复盘</span>':''}</h2>
    <p>${r.win?H(Trade.terms(c,t)):H(r.why||'谈判结束，双方未确认订单。')}</p>
   </div>
   <div class="rec-result">
    <div><span class="chop">${!r.win?'未成交':!g.ok?'未达标':'已成交'}</span>
    <span>${r.win?'成交结余':'本次结果'}</span><b class="${r.win?(r.bill.net<0?'neg':g.ok?'pos':''):''}">${r.win?money(r.bill.net):'未成交'}</b></div>
    <p class="pen">${r.win?g.label.replace('预计亏损','亏损')+'。'+(g.ok?'哪条约定帮你守住了结余？':c.id==='cup'?'再看礼盒和运费由谁承担。':'再算算加印和加急的成本。'):'未计入结余，回到关键一句再试。'}</p>
   </div>
   ${act('review:'+r.uid,'查看复盘','textlink','arrow')}
  </article>`;
 }).join('')}</div>`:
 `<article class="blank-paper">
   <header><h2>谈判复盘单</h2><div class="folio">编号 ${H(db.student)}　 /　 NO. ____</div></header>
   <div class="sheet-labels"><span>案例</span><span>成交条款</span><span>订单结余</span></div>
   <div class="blank-lines">
    <p class="pen">谈完第一单，来这里复盘。</p>
    <p>对照原话、条款和账单，回到关键的一句重谈。原记录会保留。</p>
    ${act('desk','开始第一轮谈判','btn solid','arrow')}
   </div>
  </article>`}
 <p class="hint privacy">记录只保存在当前浏览器。清除浏览数据、换设备或更换端口前，请先导出。共享设备上的匿名编号与记录彼此可见。</p>`;
}
function scoreRows(){return [...db.quizzes,...db.imports]}
function termsEditor(c,t){
 return `<div class="formgrid">
  <label>单价（美元 / ${c.unit}）<input type="number" inputmode="decimal" min="0.01" max="99999.99" step=".01" id="offerprice" value="${Trade.decimal(t.p)}" required data-autofocus></label>
  <label>定制要求<select id="addon"><option value="1" ${t.add?'selected':''}>${c.add}</option><option value="0" ${t.add?'':'selected'}>${c.basic}</option></select></label>
  <label>${c.option}<select id="fee"><option value="1" ${t.fee?'selected':''}>${c.yes}</option><option value="0" ${t.fee?'':'selected'}>${c.noFee}</option></select></label>
 </div>`;
}
function readTerms(){
 const p=Trade.price($('#offerprice').value);
 if(p===null){$('#offerprice').focus();throw Error('请输入正数单价，最多两位小数。')}
 return {p,add:$('#addon').value==='1',fee:$('#fee').value==='1'};
}
function previewCalc(){
 const box=$('#calcpreview');if(!box)return;
 const c=cse();let t;try{t=readTerms()}catch{box.innerHTML='<span class="hint">输入有效单价后显示试算。</span>';return}
 const bill=Trade.calc(c,t),g=goalStatus(bill,c);
 box.innerHTML=`<span>按当前表单：销售额 ${money(bill.income)} · 总支出 ${money(bill.cost)}</span><b class="${bill.net<0?'neg':g.ok?'pos':'warn'}">结余 ${money(bill.net)}</b><em>${g.ok?'达到目标':'未达目标'}${g.ok&&g.label!=='刚好达标'?' · '+g.label:''}</em>`;
}
function openOfferModal(manual){
 const c=cse();editState={manual};
 if(manual){
  open('自主报价',`<p class="hint">选好三项条款，系统会按整数美分核算并生成一条正式报价。买家同意后仍需你确认才会成交。</p>${termsEditor(c,baselineTerms())}<div class="calc-preview" id="calcpreview" aria-live="polite"></div>`,act('close','取消','btn')+act('post','发送报价','btn solid','send'),true);
 }else{
  if(!pending||pending.type!=='offer')return;
  open('修改识别条款',`<p class="hint">修改后不会立即发送；保存后回到确认卡，再点“确认发送报价”。</p><blockquote>${H(pending.text)}</blockquote>${termsEditor(c,pending.terms)}<div class="calc-preview" id="calcpreview" aria-live="polite"></div>`,act('close','取消','btn')+act('post','保存条款','btn solid','check'),true);
 }
 previewCalc();
}
function quiz(){
 const c=CASES.bag;
 open('独立练习 · 帆布袋要不要加急？',`<p class="hint">请独立作答，建议用时 5 分钟。所有金额均为美元，允许用计算器。共 10 分：照单全收 7 分，还盘方案 3 分。</p>
  <div class="case-brief"><p>2,000 个帆布袋，初始报价每个 $6.40，基础成本 $5.40，含普通包装和 21 天交付。加印每个另付 $0.45，改成 7 天交货整单加收 $1,300。卖方目标结余至少 $800。</p><blockquote>${c.zh}</blockquote></div>
  <h4>一、照单全收会怎样？（7 分）</h4>
  <div class="formgrid">${[['extra','整单加印费'],['fee','整单加急费'],['income','销售额'],['cost','总支出'],['net','订单结余（可填负数）']].map(([id,s])=>`<label>${s}<input id="q${id}" type="number" step="0.01" placeholder="美元"></label>`).join('')}</div>
  <h4>二、你的还盘方案（3 分）</h4>
  <p class="hint">下面三条是你可以向买家提出的条款；在右侧/下方写出回复，并算出新方案结余。</p>
  ${termsEditor(c,Trade.start(c))}
  <div class="formgrid two"><label>回复买家<textarea id="qmsg" placeholder="写出你准备给买家的回复" maxlength="420"></textarea></label><label>新方案结余<input type="number" id="qresult" step=".01" placeholder="美元"></label></div>`,act('close','取消','btn')+act('grade','提交答卷','btn solid','check'),true);
}
function grade(){
 const a={terms:readTerms(),message:$('#qmsg').value.trim(),student:db.student,uid:uid(),end:now()};
 for(const k of ['extra','fee','income','cost','net','result']){
  const input=$('#q'+k);
  if(input.value===''||!Number.isFinite(input.valueAsNumber)||Math.abs(input.valueAsNumber)>99999999||!input.checkValidity()){input.focus();throw Error('请补齐各项金额，最多两位小数。')}
  a[k]=Math.round(input.valueAsNumber*100);
 }
 if(!a.message){$('#qmsg').focus();throw Error('请写出给买家的回复。')}
 a.points=Trade.score(CASES.bag,a);db.quizzes.unshift(a);save();display();answer(a);
}
function answer(a){
 const c=CASES.bag,bill=Trade.calc(c,Trade.start(c)),alt=Trade.calc(c,a.terms);
 const fields=[['extra','整单加印费',a.extra===bill.extra,2],['fee','整单加急费',a.fee===bill.fee,2],['income','销售额',a.income===bill.income,1],['cost','总支出',a.cost===bill.cost,1],['net','订单结余',a.net===bill.net,1]];
 const termsOk=!!(a.terms.add&&alt.net>=c.goal&&alt.income<=1380000),resultOk=a.result===alt.net,hasMsg=!!a.message.trim();
 const clauseText=!a.terms.add?`所选条款没有保留“${c.add}”，不满足买家的必要条件。`:alt.income>1380000?`所选条款的买方总支出为 ${money(alt.income)}，超过 $13,800 的预算。`:alt.net<c.goal?`所选条款的结余为 ${money(alt.net)}，没有达到目标 ${money(c.goal)}。`:`按所选条款（${H(Trade.terms(c,a.terms))}）计算，结余为 ${money(alt.net)}，符合双方约束。`;
 const fillText=resultOk?`你填写的结余 ${money(a.result)} 与按条款计算的结果一致。`:`你填写的结余为 ${money(a.result)}，与按所选条款计算的 ${money(alt.net)} 不一致，因此“算对新方案结余”这一项不得分。`;
 open('独立练习 · 答卷',`<div class="result ${a.points>=8?'good':a.points>=5?'mid':'bad'}"><div><small>规则初评</small><b>${a.points} / 10</b></div><div class="result-meta">${H(a.student)}<br>${stamp(a.end)}<br>教师须复核文字与条款是否一致</div></div>
  <h4>照单全收（7 分）</h4>
  <div class="answer-rows">${fields.map(([k,s,ok,pt])=>`<div class="ansrow ${ok?'ok':'bad'}"><span>${s}<em>${pt} 分</em></span><strong>${money(a[k])}</strong><small>${ok?ic('check',15)+' 正确':ic('close',15)+' 应为 '+money(bill[k])}</small></div>`).join('')}</div>
  <h4>还盘方案（3 分）</h4>
  <blockquote class="quoted">${H(a.message)}</blockquote>
  <div class="terms readonly">${termGrid(c,a.terms)}</div>
  <div class="answer-rows">${[['写出了回复',hasMsg,1,'不得分'],['算对新方案结余',resultOk,1,resultOk?'正确':'应为 '+money(alt.net)],['所选条款满足双方约束',termsOk,1,'未满足']].map(([s,ok,pt,note])=>`<div class="ansrow ${ok?'ok':'bad'}"><span>${s}<em>${pt} 分</em></span><small>${ok?ic('check',15)+' 得分':ic('close',15)+' '+note}</small></div>`).join('')}</div>
  <div class="feedback ${termsOk?'good':'warn'}"><b>约束核对：</b>${clauseText}<br><b>填写核对：</b>${fillText}</div>
  <p class="hint">评分只反映结构化的数字与条款；文字表达是否与表单一致，请教师复核。答卷保存在当前浏览器，可在“课堂工具”中导出。</p>`,act('close','完成','btn solid'));
}
function classroom(){
 const rows=scoreRows(),sum=rows.reduce((s,a)=>s+a.points,0),mine=db.quizzes.filter(x=>x.student===db.student);
 const aiTitle=aiOn?'查看 AI 设置':cloud||(!LOCAL_LIMITS&&aiMode==='local')?'开启 AI 买家':'AI 买家使用说明';
 const aiNote=aiOn?'DeepSeek 负责理解回复与买家措辞。报价、成交及结余由程序核对。':cloud?'用课堂体验码连接 DeepSeek。没有体验码也可以用规则模式练习。':LOCAL_LIMITS?'本文件使用离线规则。请到线上版开启 AI 买家，或直接开始下面的独立练习。':aiMode==='local'?'在本机连接 DeepSeek，或直接使用规则模式练习。':'云端模型尚未配置，当前可用规则模式练习。';
 return `<section class="class-title">
  <h1>课堂工具</h1>
  <div>匿名编号 <b>${H(db.student)}</b>${act('student','更换匿名编号','textlink','user')}</div>
 </section>
 <section class="lecture">
  <div class="ai-section">
   <div><div class="folio">CLASSROOM　/　谈判演示</div><h2>${aiOn?'AI 买家已开启':'AI 买家模拟谈判'}</h2>
    <p>${aiNote}</p></div>
   ${act('setup',aiTitle,'btn solid ai-button','arrow')}
  </div>
  <section class="lesson-section">
   <div class="section-no">01</div>
   <div class="section-content">
    <div class="section-head"><h2>独立练习</h2><span>约 5 分钟　/　10 分</span></div>
    <h3>帆布袋要不要加急？</h3>
    <p>2,000 个帆布袋，买家要求维持原价、加印标志、7 天交货，但说 21 天也能接受。不看提示，找出两笔额外成本，算清照单全收的盈亏，再给出一份可行还盘。</p>
    <small>照单全收 7 分　·　还盘方案 3 分　·　提交后立即显示逐项核对</small>
   </div>
   <div class="lesson-acts">${act('quiz','开始独立练习','btn','edit')}</div>
  </section>
  <section class="lesson-section">
   <div class="section-no">02</div>
   <div class="section-content"><h2>导出与合并</h2>
    <p>同学导出匿名答卷 JSON，老师在本机批量导入。系统跳过重复答卷，不自动上传或同步。</p>
    <small>当前编号已有 ${mine.length} 份答卷，同一学生的多次练习分别统计。</small>
   </div>
   <div class="lesson-acts">${act('share','导出我的答卷','textlink','download')}${act('import','导入答卷','textlink','upload')}</div>
   <input id="files" type="file" accept=".json" multiple hidden>
  </section>
  <section class="lesson-section roster">
   <div class="section-no">03</div>
   <div class="section-content">
    <div class="section-head"><h2>答卷汇总</h2>${rows.length?act('grades','导出成绩 CSV','textlink','download'):''}</div>
  <div class="stats"><div>参与编号<b>${new Set(rows.map(a=>a.student)).size}</b></div><div>答卷数<b>${rows.length}</b></div><div>平均初评分<b>${rows.length?(sum/rows.length).toFixed(1):'—'}</b></div><div>首单结余算对<b>${rows.length?rows.filter(a=>a.net===-20000).length+' / '+rows.length:'—'}</b></div></div>
  ${rows.length?`<div class="ans-list">${rows.map(a=>`<div class="ans-card"><div><b>${H(a.student)}</b><span>${stamp(a.end)}</span><span>${db.imports.includes(a)?'已导入':'本机提交'}</span></div><strong class="${a.points>=8?'pos':a.points>=5?'warn':'neg'}">${a.points} / 10</strong>${act('ans:'+a.uid,'查看答卷','btn')}</div>`).join('')}</div>`:`<div class="roster-empty"><p>还没有答卷。完成独立练习后，答卷会自动出现在这里；也可以导入同学导出的 JSON 文件。</p></div>`}
    <small>初评只核算输入字段与条款，文字与条款是否一致需教师复核。共享设备上的记录与编号彼此可见。</small>
   </div>
  </section>
 </section>
 <div class="class-foot">${act('export','导出谈判记录 CSV','textlink','download')}${act('clear','清除本机记录','textlink dark')}</div>`;
}

/* ---------- data actions ---------- */
function packet(t,text){
 const history=db.run.turns.slice(-2).flatMap(x=>[x.text,(x.intro?.zh||'')+x.zh]);
 return {id:cse().id,t,text,history};
}
async function reply(text,intent,t){
 const c=cse(),tt=t||baselineTerms();let res;
 if(LOCAL_LIMITS){
  const v=intent==='offer'?Trade.judge(c,tt,LOCAL_LIMITS[c.id]):{kind:intent};
  res={...v,...Trade.reply(c,v.kind,tt),via:'规则'};
  if(cloud&&aiOn)try{
   const r=await cloud.call('respond',{...packet(tt,text),intent});
   if(r.kind!==v.kind)throw Error('买家回复未通过条款核对。');
   if(r.fallback&&r.via==='规则'&&r.fallbackReason==='output'){
    res.fallback=true;res.fallbackReason='output';
   }else{
    if(!r.intro?.zh||!r.intro?.en)throw Error('买家回复未通过条款核对。');
    res.intro={zh:String(r.intro.zh),en:String(r.intro.en)};res.via='DeepSeek';
   }
   if(!cloud.usage.remaining){disableCloud();toast('今日 AI 额度已用完，后续使用规则模式。')}
  }catch(e){res.fallback=true;useRules(e.message)}
 }else res=await api('respond',{...packet(tt,text),intent});
 db.run.turns.push({time:now(),text,intent,...res,t:{...tt}});
 db.run.accept=computeAccept(c,db.run.turns);
 db.run.draft='';pending=null;save();close();display(false);
 $('.turn:last-child .turn-in')?.scrollIntoView({block:'start'});
 if(res.fallbackReason==='output'&&aiOn)toast('本轮 AI 措辞未通过核对，已按条款回复。下一轮仍可使用 AI。');
 else if(res.fallback)toast('模型暂不可用或已达调用上限，本轮买家回复由规则兜底。');
}
async function send(){
 const el=$('#draft'),text=el.value.trim();
 if(!text){toast('先输入你的回复，或点“自主报价”。');el.focus();return}
 const c=cse(),prev=baselineTerms();let res,via='规则';
 const checked=Trade.interpret(c,text,prev);
 if(aiOn&&!checked.blocked&&!checked.outOfScope){
  try{const r=cloud?await cloud.call('scan',packet(prev,text)):await api('scan',packet(prev,text));
   if(!['offer','chat','ask','stop','outOfScope'].includes(r.intent)||(r.intent==='offer'&&!Trade.check(r.terms)))throw Error('云端条款无效。');
   res=r;via=r.fallback?'规则回退':'DeepSeek';if(r.fallback)toast('模型繁忙或达到调用上限，本轮改由规则识别。')}
  catch(e){if(cloud)useRules(e.message);else toast('模型连接失败，已回退到本地规则识别。'+e.message);res=checked;via='规则回退'}
 }else res=checked;
 db.run.draft=text;save();
 if(res.intent==='outOfScope'||res.outOfScope){pending={type:'block',subtype:'outOfScope',text,warn:res.warn||'这句话包含题设外条件。',via};display();return}
 if(res.intent==='stop'){pending=null;stopDialog();return}
 if(res.intent==='offer'){pending={type:'offer',text,terms:res.terms,via,warn:res.warn||'',confidence:res.confidence||'high',needsConfirm:!!res.needsConfirm};display();return}
 if(res.intent==='chat'&&res.needsConfirm){pending={type:'block',subtype:'clarify',text,warn:res.warn||'没有识别出明确报价。',via};display();return}
 pending=null;await reply(text,res.intent==='ask'?'ask':'chat',prev);
}
function deal(){
 const c=cse(),acc=acceptOf(db.run);if(!acc)return;
 open('确认这笔订单？',`<p class="hint">以下是双方同意并接受的最终条款。确认后生成结算单，你可以从任意一轮重新谈。</p>
 <div class="confirm-box"><div class="confirm-row"><span>商品</span><b>${c.item} · ${c.qty.toLocaleString('en-US')} ${c.unit}</b></div><div class="confirm-row"><span>单价</span><b>${money(acc.t.p,true)} / ${c.unit}</b></div><div class="confirm-row"><span>定制要求</span><b>${acc.t.add?c.add:c.basic}</b></div><div class="confirm-row"><span>${c.id==='cup'?'运费承担':'交付时间'}</span><b>${acc.t.fee?c.yes:c.noFee}</b></div><div class="confirm-row total"><span>合同金额</span><b>${money(acc.t.p*c.qty)}</b></div></div>`,
 act('close','继续商谈','btn')+act('complete','确认并结算','btn solid','check'));
}
function stopDialog(){
 open('结束本次谈判？','<p>将保留原有对话，并标记为未成交。未成交的报价不会计入实际结余。</p><label>放弃原因（可选）<textarea id="why" maxlength="240" placeholder="例如，无法兼顾买家的交期和目标结余。"></textarea></label>',act('close','继续商谈','btn')+act('end','记录为未成交','btn danger'));
}
function complete(win){
 if(win&&!acceptOf(db.run))return;
 const c=cse(),acc=win?acceptOf(db.run):null;
 const r={...db.run,student:db.student,win:!!win,uid:uid(),end:now(),note:'',why:$('#why')?.value.trim()||'',draft:''};
 r.t=acc?{...acc.t}:(Trade.check(last()?.t)?last().t:Trade.start(c));
 r.accept=acc;
 r.bill=win?Trade.calc(c,r.t):null;
 db.records.unshift(r);db.run=fresh(r.id);pending=null;save();close();view='review';reviewId=r.uid;compareId=null;display();window.scrollTo(0,0);
}
function rewind(id,i,confirmed=false){
 const r=getRecord(id);if(!r)return;
 if(!confirmed&&(db.run.turns.length||db.run.draft))return askReplace('force:'+id+':'+i);
 const turns=r.turns.slice(0,Number(i));
 db.student=r.student;db.run=fresh(r.id,turns,r.uid);db.run.accept=computeAccept(CASES[r.id],turns);
 pending=null;view='desk';save();close();display();window.scrollTo(0,0);toast('已保留原记录，换一种方式回复买家吧。');setTimeout(()=>$('#draft')?.focus({preventScroll:true}),0);
}
function switcher(){
 open('选择谈判案例',`<div class="cases">${Object.values(CASES).map(c=>`<button type="button" class="case ${c.id===cse().id?'current':''}" data-act="case:${c.id}"><span class="case-no">CASE ${c.no}</span><strong>${c.title}</strong><p>${c.item} · ${c.qty.toLocaleString('en-US')} ${c.unit} · 目标结余 ${money(c.goal)}</p><small>${c.id==='cup'?'读懂礼盒与运费条件':'加印与加急交期'}</small></button>`).join('')}</div><p class="hint">参与课堂测验的同学，请先完成“课堂工具”里的独立练习，再打开案例 02。</p>`,'',true);
}
function askReplace(a){open('替换当前谈判？','<p>尚未结束的对话和草稿会被丢弃。已结算的历史记录会继续保留。</p>',act('close','返回','btn')+act(a,'确认替换','btn solid'))}
function newRun(id,force=false){
 if(!force&&db.run.id!==id&&(db.run.turns.length||db.run.draft))return askReplace('new:'+id);
 if(!force&&db.run.id===id&&(db.run.turns.length||db.run.draft))return askReplace('new:'+id);
 db.run=fresh(id);pending=null;view='desk';save();close();display();window.scrollTo(0,0);
}
function info(){
 const c=cse();open('条款背景',`<h3>${c.item} · ${c.spec}</h3><p>你是上海出口商。买家为 ${c.company}，原方案为${c.orig}。每${c.unit}基础成本 ${money(c.base,true)}，${c.included}。</p><p>订单结余 = 销售额 − 基础成本 − 定制增量 − 卖方额外费用。目标是至少保留 ${money(c.goal)}，同时拿到买家的明确同意。</p><p>${c.basicInfo}</p><p class="hint">公司与人物均为虚构。案例仅供模拟教学；本次只计算首单。</p>`,act('close','知道了','btn solid'));
}
function setup(){
 if(cloud){
  const body=aiOn?
   '<div class="cloudnote"><b>已启用 '+H(model)+'</b><span>今日全班剩余 '+cloud.usage.remaining+' / '+cloud.usage.daily+' 次调用</span></div><p>每轮通常使用 1 到 2 次调用。额度在北京时间零点恢复。关闭 AI 后，本次谈判和历史记录都会保留。</p>':
   '<div class="cloudnote"><b>用自己的话还盘</b><span>用自己的话问问题或提交报价。</span></div><label>课堂体验码<input type="password" id="access" placeholder="向组织者领取 TR- 开头的体验码" autocomplete="off" autocorrect="off" spellcheck="false" maxlength="83"></label><p class="hint">体验码只在当前页面生效，刷新即清除。请勿填写 DeepSeek 密钥。没有体验码也可以继续练习。</p>';
  return open('DeepSeek 模拟买家',body+'<p class="hint">开启后，模拟订单、本轮输入和最近两轮对话会发给 DeepSeek。请使用虚构信息。成交与结余由系统按确认条款核算。</p><div role="alert" id="status"></div>',
   act('close',aiOn?'继续谈判':'使用规则模式','btn')+act(aiOn?'leaveAI':'joinAI',aiOn?'关闭 AI':'开启 AI 买家','btn solid'))
 }
 if(LOCAL_LIMITS)return open('离线演练版','<p>当前打开的是单文件离线包，只使用本地规则理解常见报价与问句，不调用大模型。</p><p>它适合断网演示、课后练习与教师分发。要体验在线 AI，请打开部署后的线上地址；需要在本机连接 DeepSeek 时，请解压完整项目并运行 <code>node server.js</code>，再在右上角填写自己的 Key。</p><p class="hint">离线包包含买家判断规则，不适合作为正式考试。离线文件与本机/线上记录分开保存。</p>',act('close','继续使用','btn solid'));
 if(aiMode==='cloud'){
  return open('线上 AI 模式',aiOn?`<div class="insight">已启用 DeepSeek（${H(model)}）。模型负责理解自由表达与生成买家措辞；买家预算、成交判断、账本与评分由程序按规则计算。</div><p>密钥只保存在服务端环境变量，不会下发到浏览器。低置信或题设外条件会被确认卡拦截；模型异常或达到调用上限时自动回退到规则，并在页面上标明。</p>`:`<div class="insight warn">线上服务尚未配置模型密钥。当前买家由规则回复，系统仍可正常练习。</div><p>管理员请在服务端设置 <code>DEEPSEEK_API_KEY</code>（可选：<code>TR_MAX_CALLS</code> 限制单个服务实例的累计调用次数；多实例部署时不是全站硬上限），重启或重新部署后生效。</p>`,act('close','知道了','btn solid'));
 }
 open('DeepSeek 设置',`<p>模型负责理解回复与生成买家措辞，数字和成交条件由程序核算。调用会将当前模拟案例与最近几轮对话发给 DeepSeek，按你的账户用量计费。请勿输入真实客户信息。</p>
 ${aiOn?`<div class="insight">已启用 ${H(model)}，密钥仅保存在本机服务内存中。关闭服务或断开后不再保留。</div>`:`<label>DeepSeek API Key<input type="password" id="secret" autocomplete="off" placeholder="仅在本机填写"></label><p class="hint">密钥仅在本机服务内存中使用；连接会发送一次短测试请求。没有 Key 时可继续使用规则模式或“自主报价”。</p>`}<div role="alert" id="status" class="red"></div>`,act('close','返回','btn')+act(aiOn?'off':'connect',aiOn?'断开连接':'测试并连接','btn solid','key'));
}
function help(){
 open('如何完成一次谈判',`<div class="guide"><h3>1　读信，核对条件</h3><p>你是出口商，目标写在订单账本里。买家来信中的每个编号都对应账本里的一行成本。可以直接输入自然语言，也可以用“自主报价”。</p>
 <h3>2　先核对，再发送</h3><p>系统把回复识别为报价后，会先给出三条款确认卡：单价、定制、运费/交期，以及预计结余。修改或确认后才会发送。识别没有把握、或出现题设外条件时，系统不会静默发送。</p>
 <h3>3　买家接受后，确认成交</h3><p>买家回复“可以接受”后，仍需你点“确认成交”才生成结算单；接受状态会一直保留，后面再问问题也不会丢。未获接受的提议不能结算。</p>
 <h3>4　复盘，从那一句重谈</h3><p>复盘页并排对照两轮原话、条款与账单。可以写笔记、导出记录，或从关键一句重谈；旧记录不会被覆盖。</p>
 <h3>5　换一道题独立判断</h3><p>“课堂工具”里是帆布袋独立练习与匿名答卷导出。共享设备上的记录彼此可见，练习记录保存在本浏览器；正式使用请先导出，再由教师复核。</p>
 <p class="hint">${cloud?(aiOn?'当前已启用云端 DeepSeek。':'当前使用规则，凭课堂体验码可开启 AI 买家。'):LOCAL_LIMITS?'当前为离线规则版。':aiMode==='cloud'?(aiOn?'当前已启用线上 DeepSeek。':'当前线上服务未配置模型密钥，使用规则回复。'):(aiOn?'当前本机已连接 DeepSeek。':'当前为本机规则模式，可点右上角填写 Key。')}低置信时系统会请你确认，而不是替你做决定。</p></div>`,act('close','知道了','btn solid'));
}
function hints(){
 const c=cse();
 open('需要提示？',`<p class="hint">提示分两级：先看问题，仍卡住再展开参考表达。主动看提示不扣分，但先试着自己判断。</p>
 <details class="hintbox" open><summary>第一级 · 先想一步</summary><ul>${c.hints1.map(x=>`<li>${x}</li>`).join('')}</ul></details>
 <details class="hintbox"><summary>第二级 · 参考表达（会填入输入框，不会自动发送）</summary><p class="hint">点击后会填入回复框，你仍可以修改并核对条款后再发送。</p><div class="hint-acts">${c.hints2.map(x=>act('hintfill:'+x.key,x.label,'btn')).join('')}</div></details>`,act('close','返回自己写','btn solid'));
}
function studentDialog(){
 open('更换匿名编号',`<label>仅用字母、数字、下划线或短横线（2 至 16 位）<input id="studentcode" maxlength="16" value="${H(db.student)}" data-autofocus></label><p>新编号从空白谈判开始。当前未结束的对话和草稿将被替换，已完成的记录保留。</p>`,act('close','取消','btn')+act('setstudent','开始新练习','btn solid'));
}

/* ---------- export / import ---------- */
function download(file,txt,type){
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([txt],{type}));a.download=file;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),1500);
}
function csv(file,rows){
 if(rows.length===1)throw Error('暂无可导出的记录。');
 const quote=x=>{let v=String(x??'');if(typeof x==='string'&&/^\s*[=\-+@]/.test(v))v="'"+v;return '"'+v.replaceAll('"','""')+'"'};
 download(file+'.csv','\ufeff'+rows.map(r=>r.map(quote).join(',')).join('\r\n'),'text/csv;charset=utf-8');
}
function exportDeals(id){
 const rows=[['匿名编号','谈判编号','源记录','时间','案例','状态','最终单价 USD','销售额 USD','支出 USD','结余 USD','买家支出 USD','轮次','学生原文','核对条款','买家回复','模式','回退标识','放弃原因','复盘笔记']];
 db.records.filter(r=>!id||r.uid===id).forEach(r=>(r.turns.length?r.turns:[null]).forEach((t,i)=>{
  rows.push([r.student,r.uid,r.from,r.end,CASES[r.id].title,r.win?'成交':'未成交',...([r.t.p,r.bill?.income,r.bill?.cost,r.bill?.net,acceptOf(r)?.spend].map(n=>r.win&&Number.isFinite(n)?n/100:'')),t?i+1:0,t?.text,t?.intent==='offer'?Trade.terms(CASES[r.id],t.t):'',(t?.intro?.zh||'')+(t?.zh||''),t?.via,t?.fallback?'规则兜底':'',r.why,r.note]);
 }));
 csv('重谈一单-谈判记录',rows);
}
async function collect(files){
 let added=0,skipped=0;const ids=new Set(scoreRows().map(x=>x.uid));
 for(const f of files)try{
  if(f.size>2000000)throw Error();
  const data=JSON.parse(await f.text());
  if(data.format!=='TradeReplay-1'||!Array.isArray(data.answers)||data.answers.length>500)throw Error();
  for(const a of data.answers){
   if(!a||!/^[a-z0-9]{8,28}$/.test(a.uid)||!/^[a-z0-9_-]{2,16}$/i.test(a.student)||!Number.isFinite(Date.parse(a.end))||typeof a.message!=='string'||a.message.length>420||!Trade.check(a.terms)||!['extra','fee','income','cost','net','result'].every(k=>Number.isSafeInteger(a[k]))||ids.has(a.uid)){skipped++;continue}
   a.points=Trade.score(CASES.bag,a);db.imports.push(a);ids.add(a.uid);added++;
  }
 }catch{skipped++}
 save();display();toast('导入 '+added+' 份，跳过重复或无效项 '+skipped+' 个。');
}

/* ---------- actions ---------- */
async function action(key){
 const [a,p,q]=key.split(':');
 switch(a){
  case 'challenge':view='challenge';display();return;
  case 'shift':return shiftUI.go(p,q);
  case 'desk':view='desk';pending=pending||null;display();window.scrollTo(0,0);return;
  case 'records':view='records';display();window.scrollTo(0,0);return;
  case 'class':view='class';display();window.scrollTo(0,0);return;
  case 'setup':return setup();
  case 'help':return view==='challenge'?shiftUI.go('guide'):help();
  case 'hint':return hints();
  case 'hintfill':{const c=cse();if(!Object.hasOwn(c,p))return;pending=null;db.run.draft=c[p];save();close();display();$('#draft')?.focus({preventScroll:true});return}
  case 'joinAI':{
   if(!cloud||aiOn||!$('#access'))return;
   const field=$('#access'),status=$('#status');
   const code=field.value.trim();field.value='';
   status.textContent='正在核对体验码与共享额度…';
   try{
    model=await cloud.connect(code);aiOn=true;close();display(false);
    toast('AI 买家已开启，请核对报价后再成交。');
   }catch(e){status.textContent=e.message;field.focus()}
   return;
  }
  case 'leaveAI':if(cloud){disableCloud();close();display(false);toast('已切回规则模式。')}return;
  case 'connect':{
   const sec=$('#secret'),s=$('#status');if(!sec.value.trim())throw Error('请在本机输入密钥。');
   s.textContent='正在测试连接…';
   try{const r=await api('setup',{key:sec.value});aiOn=!!r.enabled;model=r.model;close();display();toast('已连接 DeepSeek。')}
   catch(e){s.textContent='连接失败。'+e.message}
   finally{sec.value=''}return;
  }
  case 'off':await api('off',{});aiOn=false;close();display();toast('已断开模型，继续使用规则模式。');return;
  case 'close':return close();
  case 'info':return info();
  case 'switch':return switcher();
  case 'case':if(cse().id===p){close();return}return newRun(p);
  case 'new':return newRun(p,true);
  case 'reset':if(!db.run.turns.length&&!db.run.draft)return toast('已经是新一轮谈判。');return newRun(cse().id,false);
  case 'translate':db.translation=!db.translation;save();display(false);return;
  case 'manual':return openOfferModal(true);
  case 'editpending':return openOfferModal(false);
  case 'cancelpending':pending=null;display(false);$('#reply')?.scrollIntoView({block:'center'});$('#draft')?.focus({preventScroll:true});return;
  case 'send':return send();
  case 'sendpending':{if(!pending||pending.type!=='offer')return;const x=pending;return reply(x.text,'offer',x.terms)}
  case 'asChat':{if(!pending)return;const x=pending;return reply(x.text,'chat',baselineTerms())}
  case 'post':{
   const c=cse(),t=readTerms(),manual=!!editState?.manual;
   if(manual){close();pending=null;return reply('我方报价：'+Trade.terms(c,t)+'。','offer',t)}
   if(!pending||pending.type!=='offer')return;
   const changed=Trade.terms(c,t)!==Trade.terms(c,pending.terms);
   if(changed)pending.text=pending.text+'\n（核对后条款：'+Trade.terms(c,t)+'）';
   pending.terms=t;pending.edited=true;pending.via='人工核对';pending.confidence='high';pending.needsConfirm=false;pending.warn='';
   close();display();toast('条款已更新，请确认后再发送。');return;
  }
  case 'deal':return deal();
  case 'stop':return stopDialog();
  case 'end':return complete(false);
  case 'complete':return complete(true);
  case 'review':view='review';reviewId=p;compareId=q!==undefined&&q!==''?q:(q===''?'':null);display();window.scrollTo(0,0);return;
  case 'rewind':case 'force':return rewind(p,q,a==='force');
  case 'export':return exportDeals(p);
  case 'quiz':return quiz();
  case 'grade':return grade();
  case 'ans':{const a=scoreRows().find(x=>x.uid===p);if(a)return answer(a);return}
  case 'student':return studentDialog();
  case 'setstudent':{
   const v=$('#studentcode').value.trim();if(!/^[a-z0-9_-]{2,16}$/i.test(v))throw Error('请按要求输入匿名编号。');
   const backToChallenge=view==='challenge';
   db.student=v;newRun('cup',true);if(backToChallenge){view='challenge';display()}return;
  }
  case 'share':{const answers=db.quizzes.filter(x=>x.student===db.student);if(!answers.length)throw Error('当前编号还没有已提交的答卷。');return download('重谈一单-'+db.student+'.json',JSON.stringify({format:'TradeReplay-1',answers}),'application/json')}
  case 'import':return $('#files').click();
  case 'grades':return csv('重谈一单-答卷汇总',[['编号','时间','初评分','加印费','加急费','销售额','总支出','订单结余','还盘','新结余','回复'],...scoreRows().map(a=>[a.student,a.end,a.points,a.extra/100,a.fee/100,a.income/100,a.cost/100,a.net/100,Trade.terms(CASES.bag,a.terms),a.result/100,a.message])]);
  case 'clear':return open('确认清除本机记录？','<p>本浏览器保存的谈判、笔记、答卷和导入记录均会被清除，无法恢复。请先导出需要的资料。</p>',act('close','取消','btn')+act('wipe','确认清除','btn danger'));
  case 'wipe':db=initial();pending=null;save();close();view='desk';display();toast('已清除本机记录。');return;
 }
}
async function execute(k,b){
 if(busy)return;busy=true;
 const el=b||document.querySelector(`[data-act="${k}"]`);const old=el?.innerHTML;
 const loading=k.startsWith('shift:quick:')||['shift:review','shift:send','send','post','sendpending','asChat','connect','joinAI'].includes(k);
 if(loading&&el){el.disabled=true;el.textContent=k==='send'||k==='sendpending'?'处理中…':'请稍候…';if($('#shiftText'))$('#shiftText').readOnly=true;if($('#draft'))$('#draft').readOnly=true}
 try{await action(k)}catch(e){const msg=String(e.message||'').includes('fetch')?'服务未连接，请检查网络或重新启动本机服务。':e.message;toast(msg);if(modal.open){let x=$('#msgalert');if(!x){x=document.createElement('p');x.id='msgalert';x.className='form-error';$('.dialogbody')?.appendChild(x)}x.textContent=msg}}
 finally{busy=false;if(loading&&el&&el.isConnected){el.disabled=false;el.innerHTML=old}if($('#shiftText'))$('#shiftText').readOnly=false;if($('#draft'))$('#draft').readOnly=false}
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(b){if(modal.open&&!modal.contains(b)&&b.tagName==='A')e.preventDefault();execute(b.dataset.act,b)}});
document.addEventListener('input',e=>{
 if(view==='challenge')shiftUI.input(e.target);
 if(e.target.id==='draft'){db.run.draft=e.target.value;save()}
 if(e.target.id==='note'){const r=getRecord(e.target.dataset.id);if(r){r.note=e.target.value;save()}}
 if(['offerprice','addon','fee'].includes(e.target.id))previewCalc();
});
document.addEventListener('change',e=>{
 if(e.target.id==='compare'){compareId=e.target.value||'';display(false)}
 if(e.target.id==='files')collect(e.target.files);
});
document.addEventListener('keydown',e=>{if(e.target.id==='draft'&&e.key==='Enter'&&!e.shiftKey&&!e.isComposing&&e.keyCode!==229){e.preventDefault();execute('send')}});
modal.addEventListener('cancel',e=>{if(busy)e.preventDefault();else{modal.innerHTML='';editState=null}});
const shiftUI=createShiftUI();
display();
if(!LOCAL_LIMITS)api('status').then(x=>{aiOn=!!x.enabled;aiMode=x.mode||'local';model=x.model||'';display(false)}).catch(()=>{});
