'use strict';
const $=s=>document.querySelector(s),root=$('#root'),modal=$('#modal'), money=Trade.dollars;
const H=s=>String(s??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
const act=(key,label,cls='',ico='',title='')=>`<button type="button" class="${cls}" data-act="${key}" ${title?`title="${title}" aria-label="${title}"`:''}>${ico?ic(ico):''}${label}</button>`;
const now=()=>new Date().toISOString(), stamp=t=>new Date(t).toLocaleString('zh-CN',{month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false});
const anon=()=>'S'+Math.random().toString(36).slice(2,7).toUpperCase();
const fresh=(id='cup',turns=[],from='')=>({id,turns,from,time:now(),draft:''});
const initial=()=>({run:fresh(),records:[],quizzes:[],student:anon(),translation:true,imports:[]});
const storage='tradereplay-demo-1';
let saved;try{saved=JSON.parse(localStorage.getItem(storage))}catch{}
let db=saved?.run?saved:initial(),view='desk',busy=false,aiOn=false,pending=null,toastTimer,model='',storageOK=true;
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
const cse=()=>CASES[db.run.id], last=()=>db.run.turns.at(-1), baseline=()=>last()?.t||Trade.start(cse());
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
function toast(s){const el=$('#toast');el.textContent=s;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),3700);}
function save(){try{localStorage.setItem(storage,JSON.stringify(db))}catch{if(storageOK)toast('此浏览器无法保存，请在关闭页面前导出记录。');storageOK=false}}
function open(title,body,foot='',wide=false){
 modal.className=wide?'wide':'';
 modal.innerHTML=`<header><h2>${title}</h2>${act('close','','icon','close','关闭')}</header><div class="dialogbody">${body}</div>${foot?`<footer>${foot}</footer>`:''}`;
 if(!modal.open)modal.showModal();modal.scrollTop=0;
}
function close(){modal.close();modal.innerHTML=''}
function row(a,b,cls=''){return `<div class="row ${cls}"><span>${a}</span><strong>${b}</strong></div>`}
function top(){
 return `<header class="topbar"><div class="frame nav"><div class="brand">${logo}<div><b>重谈一单</b><small>TradeReplay</small></div></div>
 <nav>${[['desk','谈判工作台','chat'],['records','复盘记录','history'],['class','课堂工具','school']].map(([a,b,i])=>act(a,b,view===a?'active':'',i)).join('')}</nav>
 <div class="right">${act('setup',`<i class="dot ${aiOn?'green':''}"></i>${aiOn?'DeepSeek':cloud?'开启 AI':'离线模式'}${ic('down',14)}`,'mode','','模型设置')}${act('help','','icon','help','使用指南')}</div>
 </div></header>`
}
function summary(c){
 return `<aside class="card sheet"><div class="illustration">${art(c)}<span class="serial">${ic('ship',16)} 上海 ${ic('arrow',16)} ${c.destination}</span></div>
 <div class="sheetbody"><h3>${ic('list',19)}订单资料<small>USD</small></h3>
 ${row('采购数量',c.qty.toLocaleString('en-US')+' '+c.unit)}
 ${row('初始报价',money(c.initial,true)+' <small>/ '+c.unit+'</small>')}
 ${row('基础成本',money(c.base,true)+' <small>/ '+c.unit+'</small>')}
 <div class="extra"><h4>附加成本</h4>
 ${row(c.add,'+'+money(c.extra,true)+' <small>/ '+c.unit+'</small>')}
 ${row(c.feeName,'+'+money(c.fee)+' <small>/ 单</small>')}</div>
 <div class="goal">${ic('target',22)}<b>目标结余</b><strong>≥ ${money(c.goal)}</strong></div>
 </div></aside>`;
}
function bubble(c,x,idx){
 const text=x.intro?.en?H(x.intro.en)+' ':'', trans=x.intro?.zh?H(x.intro.zh)+' ':'';
 return `<div class="incoming"><div class="bubble"><div class="english" lang="en">${text}${H(x.en)}</div>
 ${db.translation?`<div class="zh">${trans}${H(x.zh)}</div>`:''}</div>
 ${idx===-1?act('translate',db.translation?'收起译文':'查看中文译文','translate','translate'):`<small class="source">${x.via==='DeepSeek'?'DeepSeek 对话，条款由规则核对':'规则回复'}</small>`}</div>`
}
function turns(c,run,canReplay=false,rid=''){
 return bubble(c,c,-1)+run.turns.map((x,i)=>`<div class="outgoing"><div>${H(x.text)}${x.intent==='offer'?`<small>${H(Trade.terms(c,x.t))}</small>`:''}</div>${canReplay?act('rewind:'+rid+':'+i,'从这句重谈','link','undo'):''}</div>${bubble(c,x,i)}`).join('');
}
function desk(){
 const c=cse(),r=db.run,count=db.records.filter(x=>x.id===c.id&&x.student===db.student).length+1,ok=last()?.kind==='ok';
 return `<div class="titleline"><div><span class="index">案例 ${c.no}</span><h1>${c.title}</h1>${act('switch','切换案例','subtle','switch')}</div>
 <div class="steps"><b class="${!ok?'current':''}"><i>1</i> 商谈</b><em></em><b class="${ok?'current':''}"><i>2</i> 确认</b><em></em><b><i>3</i> 复盘</b></div></div>
 <section class="desk">${summary(c)}
 <article class="card chat"><header><span class="headpic">${portrait(c)}</span><div><h3>${c.name}</h3><p>${c.company} <span>·</span> ${c.country}${c.destination}</p></div>
 <div class="right"><span class="round">第 ${count} 次谈判</span>${act('reset','','icon','reset','重新开始本次谈判')}</div></header>
 <div id="stream" class="stream" aria-live="polite"><div class="start"><span>${r.from?'已回到谈判节点':'买家发来询盘'}</span></div>${turns(c,r)}
 ${ok?`<div class="approve">${ic('check')} 买家接受了你的提议，请核对后确认。${act('deal','确认成交','primary')}</div>`:''}
 </div>
 <div class="tools"><div class="quick">${act('quick:accept','接受条件','chip','check')+act('quick:ask',c.askLabel,'chip','chat')+act('quick:alternative',c.alternativeLabel,'chip','switch')+act('manual','自主报价','chip','edit')}</div>
 <div class="editor"><textarea id="draft" rows="2" maxlength="600" aria-label="回复买家" placeholder="输入你的回复，支持中文或英文…">${H(r.draft)}</textarea>
 <div class="editfoot">${act('stop','结束谈判','plain','flag')}<span class="tip">Enter 发送，Shift + Enter 换行</span>${act('send','发送','primary send','send')}</div></div></div>
 </article></section><div class="under"><span>${ic('bulb',16)} ${H(c.basicInfo)}</span>${act('info','查看案例说明','link','book')}</div>`
}
function display(scroll=true){
 root.innerHTML=top()+`<main class="frame">${view==='desk'?desk():view==='records'?records():classroom()}</main>`;
 if(scroll&&$('#stream'))$('#stream').scrollTop=$('#stream').scrollHeight;
}
function termsEditor(c,t){
 return `<div class="formgrid">
 <label>单价（美元 / ${c.unit}）<input type="number" inputmode="decimal" min="0.01" max="99999.99" step=".01" id="offerprice" value="${Trade.decimal(t.p)}" required></label>
 <label>定制要求<select id="addon"><option value="1" ${t.add?'selected':''}>${c.add}</option><option value="0" ${t.add?'':'selected'}>${c.basic}</option></select></label>
 <label>${c.option}<select id="fee"><option value="1" ${t.fee?'selected':''}>${c.yes}</option><option value="0" ${t.fee?'':'selected'}>${c.noFee}</option></select></label></div>`
}
function readTerms(){
 const p=Trade.price($('#offerprice').value);
 if(p===null){$('#offerprice').focus();throw Error('请输入正数单价，最多两位小数。')}
 return {p,add:$('#addon').value==='1',fee:$('#fee').value==='1'};
}
async function api(name,data){
 const res=await fetch('/api/'+name,data?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),signal:AbortSignal.timeout(24000)}:{cache:'no-store'});
 const r=await res.json();if(!res.ok)throw Error(r.error||'本机服务请求失败');return r
}
function packet(t,text){
 const history=db.run.turns.slice(-2).flatMap(x=>[x.text,(x.intro?.zh||'')+x.zh]);
 return {id:cse().id,t,text,history};
}
function offer(text,result,manual=false){
 const c=cse();pending={text,...result,manual};
 open(manual?'自主报价':'确认回复条款',`<p class="hint">${manual?'选好条件后，系统会生成一条明确的报价。':(result.via||'本地规则')+' 已提取以下条款。请核对，修改后以表单为准。'}</p>
 ${text?`<blockquote>${H(text)}</blockquote>`:''}
 ${termsEditor(c,result.terms)}
 <p class="hint">本次仅核对 ${c.qty.toLocaleString('en-US')} ${c.unit}的订单。买家同意后，你仍可以继续谈。</p>`,
 (manual?'':act('asChat','仅作沟通','plain'))+act('close','返回','secondary')+act('post','发送报价','primary','send'),true)
}
async function reply(text,intent,t){
 const c=cse();let res;
 if(LOCAL_LIMITS){
  const v=intent==='offer'?Trade.judge(c,t,LOCAL_LIMITS[c.id]):{kind:intent};
  res={...v,...Trade.reply(c,v.kind,t),via:'规则'};
  if(cloud&&aiOn)try{
   const r=await cloud.call('respond',{...packet(t,text),intent});
   if(r.kind!==v.kind||!r.intro?.zh||!r.intro?.en)throw Error('买家回复未通过条款核对。');
   res.intro={zh:String(r.intro.zh),en:String(r.intro.en)};res.via='DeepSeek';
   if(!cloud.usage.remaining){disableCloud();toast('今日 AI 额度已用完，后续使用规则模式。')}
  }catch(e){useRules(e.message)}
 }else res=await api('respond',{...packet(t,text),intent});
 db.run.turns.push({time:now(),text,t,intent,...res});db.run.draft='';save();close();display();
 if(res.fallback)toast('本轮使用规则回复，模型未能生成有效内容。');
}
async function send(){
 const text=$('#draft').value.trim();if(!text){toast('先输入回复，或点击快捷回复。');$('#draft').focus();return}
 const c=cse(),t=baseline();let res;
 if(aiOn)try{
  const r=cloud?await cloud.call('scan',packet(t,text)):await api('scan',packet(t,text));
  if(!Trade.check(r.terms)||!['ask','chat','offer','stop'].includes(r.intent))throw Error('无法核对回复。');
  res=r;
 }catch(e){if(cloud)useRules(e.message);else toast('已回退到本地识别。'+e.message)}
 if(!res)res=Trade.interpret(c,text,t);
 if(res.intent==='stop')return stopDialog();
 if(res.intent==='offer')return offer(text,res);
 if(res.warn&&!aiOn&&res.intent==='chat'&&/单价|金额/.test(res.warn)){toast(res.warn);return offer(text,res)}
 await reply(text,res.intent,t);
}
function deal(){
 const t=last();if(t?.kind!=='ok')return;
 open('确认这笔订单？',`<p class="hint">以下是双方同意的最终条款。确认后生成结算单，你可以从任意一轮重新谈。</p>
 ${row(cse().item,cse().qty.toLocaleString('en-US')+cse().unit)}${row('单价',money(t.t.p,true))}${row('定制要求',t.t.add?cse().add:cse().basic)}${row(cse().option,t.t.fee?cse().yes:cse().noFee)}${row('合同金额',money(t.t.p*cse().qty))}`,
 act('close','继续商谈','secondary')+act('complete','确认并结算','primary','check'))
}
function stopDialog(){
 open('结束本次谈判？','<p>将保留原有对话，并标记为未成交。未成交的报价不会计入实际结余。</p><label>放弃原因（可选）<textarea id="why" maxlength="240" placeholder="例如，无法兼顾买家的交期和目标结余。"></textarea></label>',act('close','继续商谈','secondary')+act('end','记录为未成交','primary'))
}
const getRecord=id=>db.records.find(r=>r.uid===id);
function complete(win){
 if(win&&last()?.kind!=='ok')return;
 const r={...db.run,student:db.student,win,uid:uid(),end:now(),note:'',why:$('#why')?.value.trim()||'',draft:''};
 r.t=last()?.t||Trade.start(cse());r.bill=win?Trade.calc(cse(),r.t):null;
 db.records.unshift(r);db.run=fresh(r.id);save();close();view='records';display();review(r.uid);
}
const delta=n=>(n>0?'+':'')+money(n);
function comparison(r,p){
 const c=CASES[r.id],x=p?p.bill:Trade.calc(c,Trade.original(c)),y=r.bill;
 if(!x||!y)return '<p class="hint">有一轮未成交，只对比条款，不计算两次成交差额。</p>';
 const step=y.net-x.net;
 const before=p?p.turns.at(-1).spend:undefined,after=r.turns.at(-1).spend;
 let explain='';
 if(before!==undefined&&after!==undefined&&c.id==='cup'){
  const gain=before-after+step;
  explain=`<p class="insight">买家总支出从 ${money(before)} 变为 ${money(after)}（货款及自付运费）。${gain===0?'运输总成本没有变化。':'双方运输总成本'+(gain>0?'减少 ':'增加 ')+money(Math.abs(gain))+'。'}卖方结余变化为 ${delta(step)}。</p>`
 }
 return `<div class="breakdown"><table><thead><tr><th>收支项目</th><th>${p?'对照成交':'原报价'}</th><th>本次成交</th><th>对结余影响</th></tr></thead><tbody>
 ${[['income','销售额'],['base','基础成本'],['extra',c.add],['fee',c.feeName],['net','订单结余']].map(([k,n])=>{let a=(y[k]-x[k])*(k==='net'||k==='income'?1:-1);return `<tr><td>${n}</td><td>${money(x[k])}</td><td>${money(y[k])}</td><td class="${a<0?'red':a>0?'teal':''}">${delta(a)}</td></tr>`}).join('')}</tbody></table></div>${explain}`
}
function review(id,compare){
 const r=getRecord(id);if(!r)return;const c=CASES[r.id],index=db.records.indexOf(r);
 const others=db.records.filter(x=>x.uid!==id&&x.id===r.id&&x.student===r.student&&x.win);
 const p=compare!==undefined?others.find(x=>x.uid===compare):others.find(x=>x.uid===r.from)||others.find(x=>db.records.indexOf(x)>index);
 const b=r.bill;
 open('订单复盘',`<div class="infobar">${c.title}　${stamp(r.end)}　${r.student}</div>
 <div class="result ${!b?'neutral':b.net<c.goal?'loss':''}"><div><small>${b?'本单结余':'本次结果'}</small><b>${b?money(b.net):'未成交'}</b></div><div>${b?(b.net>=c.goal?'已达到目标':'距离目标还差 '+money(c.goal-b.net)):'未计入业绩'}<br><small>目标结余 ${money(c.goal)}</small></div></div>
 ${b?`<div class="comphead"><h3>收支对比</h3><select aria-label="对照订单" id="compare" data-id="${id}"><option value="">对比原始报价</option>${others.map(x=>`<option value="${x.uid}" ${x===p?'selected':''}>对比 ${stamp(x.end)} · ${money(x.bill.net)}</option>`).join('')}</select></div>
 ${comparison(r,p)}
 <p class="hint">按本次条款，保本单价为 ${money(b.min,true)}，达到目标需至少 ${money(b.target,true)} / ${c.unit}。试算不代表买家会接受。</p>
 <h3>最终承诺</h3><blockquote>${H(r.turns.at(-1).text)}<br><b>${H(Trade.terms(c,r.t))}</b></blockquote>`:
 `<p class="insight">${H(r.why||'你结束了这次谈判。可回到之前的消息尝试新的条件。')}</p>`}
 <details id="detail"><summary>完整对话与逐句重谈（${r.turns.length} 轮）</summary><div class="transcript">${turns(c,r,true,id)}</div></details>
 <label class="reflection">复盘笔记<textarea id="note" data-id="${id}" maxlength="420" placeholder="哪一句改变了结余？下次你会先问什么？（自动保存）">${H(r.note)}</textarea></label>`,
 act('export:'+id,'导出记录','plain','download')+act('close','查看历史','secondary')+act('rewind:'+id+':0','重谈一单','primary','undo'),true)
}
function rewind(id,i,confirmed=false){
 const r=getRecord(id);if(!r)return;
 if(!confirmed&&(db.run.turns.length||db.run.draft))return askReplace('force:'+id+':'+i);
 db.student=r.student;db.run=fresh(r.id,r.turns.slice(0,Number(i)),r.uid);
 view='desk';save();close();display();toast('已保留原记录，换一种方式回复买家吧。');$('#draft').focus({preventScroll:true})
}
function records(){
 return `<div class="titleline"><h1>复盘记录</h1>${db.records.length?act('export','导出全部','secondary','download'):''}</div>
 <article class="card panel">${!db.records.length?`<div class="empty">${ic('history',40)}<h2>这里会保存每一次谈判</h2><p>完成一笔订单后，对照成本明细，回到关键的一句重新谈。</p>${act('desk','开始谈判','primary','arrow')}</div>`:
 `<div class="paneltitle"><h3>本机谈判记录（${db.records.length}）</h3><span>选择一笔订单，查看费用与当时的原话。</span></div>
 ${db.records.map(r=>`<div class="record"><div><h3>${CASES[r.id].title}<small>${r.from?'重谈':'首谈'}</small></h3><p>${stamp(r.end)}　${r.student}　${r.turns.length} 轮</p></div><div class="recterms">${r.win?H(Trade.terms(CASES[r.id],r.t)):'未确认订单'}</div><b class="${r.win?(r.bill.net<0?'red':'teal'):''}">${r.win?money(r.bill.net):'未成交'}</b>${act('review:'+r.uid,'查看复盘','secondary')}</div>`).join('')}`}</article>
 <p class="hint">记录仅保存在当前浏览器。清除浏览数据或更换设备前，请先导出。</p>`
}
function switcher(){
 open('选择谈判案例',`<div class="cases">${Object.values(CASES).map(c=>`<button class="case" data-act="case:${c.id}"><div>${art(c,c.id)}</div><strong>${c.no}　${c.title}</strong><p>${c.id==='cup'?'包装与运费分摊':'定制与加急交付'}　·　目标 ${money(c.goal)}</p></button>`).join('')}</div><p class="hint">参与课堂测验的同学，请先完成“课堂工具”里的独立练习，再打开案例 02。</p>`,'',true)
}
function askReplace(a){open('替换当前谈判？','<p>尚未结束的对话和草稿会被丢弃。已结算的历史记录将继续保留。</p>',act('close','返回','secondary')+act(a,'确认替换','primary'))}
function newRun(id,force=false){
 if(!force&&(db.run.turns.length||db.run.draft))return askReplace('new:'+id);
 db.run=fresh(id);view='desk';save();close();display();
}
function info(){
 const c=cse();open('案例说明',`<h3>${c.item}　${c.spec}</h3>
 <p>你是上海出口商。买家为 ${c.company}，原方案为${c.orig}。每${c.unit}基础成本 ${money(c.base,true)}，${c.included}。</p>
 <p>订单结余 = 销售额 − 基础成本 − 定制增量 − 卖方额外费用。目标是至少保留 ${money(c.goal)}，同时拿到买家的明确同意。</p><p>${c.basicInfo}</p>
 <p class="hint">公司与人物均为虚构。案例仅供模拟教学。</p>`,act('close','知道了','primary'))
}
function setup(){
 if(cloud){
  const body=aiOn?
   '<div class="cloudnote"><b>已启用 '+H(model)+'</b><span>今日全班剩余 '+cloud.usage.remaining+' / '+cloud.usage.daily+' 次调用</span></div><p>每轮通常使用 1 到 2 次调用。额度在北京时间零点恢复。关闭 AI 后，本次谈判和历史记录都会保留。</p>':
   '<div class="cloudnote"><b>用自己的话还盘</b><span>试试“礼盒可以保留，贵方能安排提货吗？”</span></div><label>课堂体验码<input type="password" id="access" placeholder="向组织者领取 TR- 开头的体验码" autocomplete="off" autocorrect="off" spellcheck="false" maxlength="83"></label><p class="hint">体验码只在当前页面生效，刷新即清除。请勿填写 DeepSeek 密钥。没有体验码也可以继续练习。</p>';
  return open('DeepSeek 模拟买家',body+'<p class="hint">开启后，模拟订单、本轮输入和最近两轮对话会发给 DeepSeek。请使用虚构信息。成交与结余由系统按确认条款核算。</p><div role="alert" id="status"></div>',
   act('close',aiOn?'继续谈判':'使用规则模式','secondary')+act(aiOn?'leaveAI':'joinAI',aiOn?'关闭 AI':'开启 AI 买家','primary'))
 }
 if(LOCAL_LIMITS)return open('离线演示版','<p>当前使用本地规则理解常见报价与问句，不调用大模型。你可以点击“自主报价”直接核对条件。</p><p>需要 DeepSeek 时，请解压完整项目，双击“启动本机版.cmd”，在打开的本机网页右上角点击“离线模式”连接。</p><p class="hint">离线文件与本机网页的记录分开保存，可从课堂工具导出结果。</p>',act('close','继续离线使用','primary'));
 open('DeepSeek 设置',`<p>模型负责理解回复与生成买家措辞，数字和成交条件由程序核算。调用会将当前模拟案例与最近的对话发给 DeepSeek，按你的账户用量计费。请勿输入真实客户信息。</p>
 ${aiOn?`<div class="insight">已启用 ${H(model)}，关闭服务后不保留手动填写的密钥。</div>`:`<label>DeepSeek API Key<input type="password" id="secret" autocomplete="off" placeholder="仅在本机填写"></label><p class="hint">密钥仅在本机服务内存中使用。连接会发送一次短测试请求。你可以随时断开。</p>`}<div role="alert" id="status"></div>`,
 act('close','返回','secondary')+act(aiOn?'off':'connect',aiOn?'断开连接':'测试并连接','primary','key'))
}
function help(){
 open('如何完成一次谈判',`<div class="guide"><h3>1　看成本，问条件</h3><p>你是出口商，目标写在订单资料里。可以直接输入问题，也可以选快捷回复，再点击发送。</p>
 <h3>2　核对条款，确认成交</h3><p>识别为报价时，核对单价、定制和交付条件。若识别有误可以改表单、仅作沟通或用自主报价。买家接受后仍须你确认，才会结算。</p>
 <h3>3　对照结果，重谈一句</h3><p>复盘页可查看收支、写笔记、从某句重谈。原记录不变。同一编号和案例下可对比多次结果。</p>
 <h3>4　换一道题独立判断</h3><p>“课堂工具”里有帆布袋测验和匿名记录导出。编号与记录仅保存在本浏览器，单机试用不适合正式考试。</p>
 <p class="hint">${aiOn?'当前已启用 DeepSeek。':'当前为离线规则模式，可识别常见中英文措辞，复杂条件请用自主报价。'}</p></div>`,act('close','知道了','primary'))
}
function quiz(){
 const c=CASES.bag;
 open('独立练习 · 帆布袋要不要加急？',`<p class="hint">请独立作答，建议用时 5 分钟。所有金额均为美元，允许用计算器。</p>
 <p>2,000 个帆布袋，初始报价每个 $6.40，基础成本 $5.40，含普通包装和 21 天交付。加印每个另付 $0.45，改成 7 天交货整单加收 $1,300。卖方目标结余至少 $800。</p>
 <blockquote>${c.zh}</blockquote>
 <h4>照单全收会怎样？（7 分）</h4>
 <div class="formgrid">${[['extra','整单加印费'],['fee','加急费'],['income','销售额'],['cost','总支出'],['net','订单结余（可填负数）']].map(([id,s])=>`<label>${s}<input id="q${id}" type="number" step="0.01" placeholder="美元"></label>`).join('')}</div>
 <h4>你的还盘方案（3 分）</h4>${termsEditor(c,Trade.start(c))}
 <label>回复买家<textarea id="qmsg" placeholder="写出你准备给买家的回复" maxlength="420"></textarea></label>
 <label>新方案结余<input type="number" id="qresult" step=".01" placeholder="美元"></label>`,act('close','取消','secondary')+act('grade','提交答卷','primary','check'),true);
}
function grade(){
 const a={terms:readTerms(),message:$('#qmsg').value.trim(),student:db.student,uid:uid(),end:now()};
 for(let k of ['extra','fee','income','cost','net','result']){
  const input=$('#q'+k);
  if(input.value===''||!Number.isFinite(input.valueAsNumber)||Math.abs(input.valueAsNumber)>99999999||!input.checkValidity()){input.focus();throw Error('请补齐各项金额，最多两位小数。')}
  a[k]=Math.round(input.valueAsNumber*100);
 }
 if(!a.message)throw Error('请写出给买家的回复。');
 a.points=Trade.score(CASES.bag,a);db.quizzes.unshift(a);save();display();answer(a)
}
function answer(a){
 const c=CASES.bag, bill=Trade.calc(c,Trade.start(c)),alt=Trade.calc(c,a.terms);
 open('独立练习 · 答卷',`<div class="result"><div><small>规则初评</small><b>${a.points} / 10</b></div><div>${a.student}<br>${stamp(a.end)}</div></div>
 ${[['extra','加印费'],['fee','加急费'],['income','销售额'],['cost','总支出'],['net','结余']].map(([k,s])=>row(s,money(a[k])+(a[k]===bill[k]?'　✓':'　应为 '+money(bill[k])),a[k]===bill[k]?'':'red')).join('')}
 <blockquote>${H(a.message)}<br>${H(Trade.terms(c,a.terms))}</blockquote>
 <p>你填写的结余为 ${money(a.result)}，按所选条款计算为 ${money(alt.net)}。${!a.terms.add?'买家要求保留标志。':alt.income>1380000?'超过了买方总预算。':alt.net<c.goal?'没有达到卖方目标。':'符合双方约束。'}</p>
 <p class="hint">两项额外费用各 2 分，销售额、支出和结余各 1 分。还盘有回复、算对新结余、满足双方约束各 1 分。请老师复核文字与条款是否一致。</p>`,act('close','完成','primary'))
}
const scoreRows=()=>[...db.quizzes,...db.imports];
function classroom(){
 const rows=scoreRows(),sum=rows.reduce((s,a)=>s+a.points,0);
 return `<div class="titleline"><h1>课堂工具</h1>${act('student','编号 '+db.student,'secondary','user')}</div><div class="lesson grid2">
 <article class="card panel"><div class="eyebrow">独立练习　/　5 分钟</div><h2>帆布袋要不要加急？</h2>
 <p>换一笔新订单，不看复盘提示。找出两笔额外成本，算清盈亏，再给买家一份可行的还盘。</p>${act('quiz','开始独立练习','primary','edit')}</article>
 <article class="card panel"><div class="eyebrow">本机课堂记录</div><h2>收集匿名答卷</h2>
 <p>每位同学导出答卷文件，老师可在自己的设备上合并。不会自动上传或联网同步。</p><div class="actions">${act('share','导出答卷','secondary','download')+act('import','导入答卷','secondary','upload')}</div><input id="files" type="file" accept=".json" multiple hidden></article></div>
 <article class="card panel roster"><div class="paneltitle"><h3>答卷汇总</h3>${rows.length?act('grades','导出成绩 CSV','secondary','download'):''}</div>
 <div class="stats"><div>参与编号<b>${new Set(rows.map(a=>a.student)).size}</b></div><div>答卷数<b>${rows.length}</b></div><div>平均初评分<b>${rows.length?(sum/rows.length).toFixed(1):'—'}</b></div><div>首单结余算对<b>${rows.length?rows.filter(a=>a.net===-20000).length+' / '+rows.length:'—'}</b></div></div>
 ${rows.map(a=>`<div class="record"><b>${a.student}</b><span>${stamp(a.end)}</span><span>${db.imports.includes(a)?'已导入':'本机提交'}</span><b class="teal">${a.points} / 10</b>${act('ans:'+a.uid,'查看答卷','secondary')}</div>`).join('')}
 <p class="hint">按答卷计分，重复练习分别统计。使用虚构信息即可。换人试用前更换编号，同一浏览器里的历史记录彼此可见。</p></article>
 <div class="under">${act('export','导出谈判 CSV','link','download')+act('clear','清除本机记录','plain')}</div>`
}
function download(file,txt,type){
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([txt],{type}));a.download=file;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),1500)
}
function csv(file,rows){
 if(rows.length===1)throw Error('暂无可导出的记录。');
 const quote=x=>{let v=String(x??'');if(typeof x==='string'&&/^\s*[=\-+@]/.test(v))v="'"+v;return '"'+v.replaceAll('"','""')+'"'};
 download(file+'.csv','\ufeff'+rows.map(r=>r.map(quote).join(',')).join('\r\n'),'text/csv;charset=utf-8')
}
function exportDeals(id){
 const rows=[['匿名编号','谈判编号','源记录','时间','案例','状态','最终单价 USD','销售额 USD','支出 USD','结余 USD','买家支出 USD','轮次','学生原文','核对条款','买家回复','模式','放弃原因','复盘笔记']];
 db.records.filter(r=>!id||r.uid===id).forEach(r=>(r.turns.length?r.turns:[null]).forEach((t,i)=>{
 rows.push([r.student,r.uid,r.from,r.end,CASES[r.id].title,r.win?'成交':'未成交',...([r.t.p,r.bill?.income,r.bill?.cost,r.bill?.net,r.turns.at(-1)?.spend].map(n=>r.win?n/100:'')),t?i+1:0,t?.text,t?.intent==='offer'?Trade.terms(CASES[r.id],t.t):'',(t?.intro?.zh||'')+(t?.zh||''),t?.via,r.why,r.note])
 }));csv('重谈一单-谈判记录',rows)
}
async function collect(files){
 let added=0,skipped=0;
 const ids=new Set(scoreRows().map(x=>x.uid));
 for(const f of files)try{
  if(f.size>2000000)throw Error();
  const data=JSON.parse(await f.text());
  if(data.format!=='TradeReplay-1'||!Array.isArray(data.answers)||data.answers.length>500)throw Error();
  for(const a of data.answers){
   if(!a||!/^[a-z0-9]{8,28}$/.test(a.uid)||!/^[a-z0-9_-]{2,16}$/i.test(a.student)||!Number.isFinite(Date.parse(a.end))||typeof a.message!=='string'||a.message.length>420||!Trade.check(a.terms)||!['extra','fee','income','cost','net','result'].every(k=>Number.isSafeInteger(a[k]))||ids.has(a.uid)){skipped++;continue}
   a.points=Trade.score(CASES.bag,a);db.imports.push(a);ids.add(a.uid);added++;
  }
 }catch{skipped++}
 save();display();toast('导入 '+added+' 份，跳过重复或无效项 '+skipped+' 个。')
}
async function action(key){
 const [a,p,q]=key.split(':');
 switch(a){
  case 'desk':case 'records':case 'class':view=a;display();window.scrollTo(0,0);return;
  case 'setup':return setup();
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
   try{const res=await api('setup',{key:sec.value});aiOn=res.enabled;model=res.model;close();display();toast('已连接 DeepSeek。')}catch(e){s.textContent='连接失败。'+e.message}
   finally{sec.value=''}return;
  }
  case 'off':await api('off',{});aiOn=false;close();display();return;
  case 'close':return close();
  case 'info':return info();case 'help':return help();
  case 'switch':return switcher();
  case 'case':if(cse().id===p){close();return}return newRun(p);
  case 'new':return newRun(p,true);
  case 'reset':if(!db.run.turns.length&&!db.run.draft)return toast('已经是新一轮谈判。');return newRun(cse().id);
  case 'quick':$('#draft').value=db.run.draft=cse()[p];save();$('#draft').focus({preventScroll:true});return;
  case 'translate':{
   db.translation=!db.translation;save();display(false);
   if(modal.open){const id=$('#compare')?.dataset.id||$('#note')?.dataset.id;const val=$('#compare')?.value;if(id){review(id,val);$('#detail').open=true;$('#detail').scrollIntoView()}}return
  }
  case 'manual':return offer('',{terms:baseline()},true);
  case 'send':return send();
  case 'post':{
    const t=readTerms(),c=cse(),changed=Trade.terms(c,t)!==Trade.terms(c,pending.terms);
    const text=pending.manual?'我方报价：'+Trade.terms(c,t)+'。':pending.text+(changed?'\n核对后以此为准：'+Trade.terms(c,t):'');
    return reply(text,'offer',t)
  }
  case 'asChat':return reply(pending.text,'chat',baseline());
  case 'deal':return deal();
  case 'stop':return stopDialog();case 'end':return complete(false);
  case 'complete':return complete(true);
  case 'review':return review(p);
  case 'rewind':case 'force':return rewind(p,q,a==='force');
  case 'export':return exportDeals(p);
  case 'quiz':return quiz();case 'grade':return grade();case 'ans':return answer(scoreRows().find(x=>x.uid===p));
  case 'student':return open('更换匿名编号',`<label>仅用字母、数字、下划线或短横线（2 至 16 位）<input id="studentcode" maxlength="16" value="${anon()}"></label><p>新编号从空白谈判开始。当前未结束的对话和草稿将被替换，已完成的记录保留。</p>`,act('close','取消','secondary')+act('setstudent','开始新练习','primary'));
  case 'setstudent':{
    const v=$('#studentcode').value.trim();if(!/^[a-z0-9_-]{2,16}$/i.test(v))throw Error('请按要求输入匿名编号。');
    db.student=v;newRun('cup',true);return;
  }
  case 'share':{const answers=db.quizzes.filter(x=>x.student===db.student);
   if(!answers.length)throw Error('当前编号还没有已提交的答卷。');
   return download('重谈一单-'+db.student+'.json',JSON.stringify({format:'TradeReplay-1',answers}),'application/json')}
  case 'import':return $('#files').click();
  case 'grades':return csv('重谈一单-答卷汇总',[['编号','时间','初评分','加印费','加急费','销售额','总支出','订单结余','还盘','新结余','回复'],...scoreRows().map(a=>[a.student,a.end,a.points,a.extra/100,a.fee/100,a.income/100,a.cost/100,a.net/100,Trade.terms(CASES.bag,a.terms),a.result/100,a.message])]);
  case 'clear':return open('确认清除本机记录？','<p>本浏览器保存的谈判、笔记、答卷和导入记录均会被清除，无法恢复。请先导出需要的资料。</p>',act('close','取消','secondary')+act('wipe','确认清除','danger'));
  case 'wipe':db=initial();save();close();display();toast('已清除本机记录。');return;
 }
}
async function execute(k,b){
 if(busy)return;busy=true;
 const el=b||document.querySelector('[data-act="send"]');const old=el?.innerHTML;
 const loading=['send','post','asChat','connect','joinAI'].includes(k);
 if(loading&&el){el.disabled=true;el.textContent=k==='send'?'处理中…':'请稍候…';if($('#draft'))$('#draft').readOnly=true}
 try{await action(k)}catch(e){const msg=e.message.includes('fetch')?'本机服务未连接，请重新启动。':e.message;toast(msg);if(modal.open){let x=$('#msgalert');if(!x){x=document.createElement('p');x.id='msgalert';x.className='red';$('.dialogbody').appendChild(x)}x.textContent=msg}}
 finally{busy=false;if(loading&&el&&el.isConnected){el.disabled=false;el.innerHTML=old}if($('#draft'))$('#draft').readOnly=false}
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(b)execute(b.dataset.act,b)});
document.addEventListener('input',e=>{
 if(e.target.id==='draft'){db.run.draft=e.target.value;save()}
 if(e.target.id==='note'){getRecord(e.target.dataset.id).note=e.target.value;save()}
});
document.addEventListener('change',e=>{
 if(e.target.id==='compare')review(e.target.dataset.id,e.target.value);
 if(e.target.id==='files')collect(e.target.files)
});
document.addEventListener('keydown',e=>{
 if(e.target.id==='draft'&&e.key==='Enter'&&!e.shiftKey&&!e.isComposing&&e.keyCode!==229){e.preventDefault();execute('send')}
});
modal.addEventListener('cancel',e=>{if(busy)e.preventDefault();else modal.innerHTML=''});
display();
if(!LOCAL_LIMITS)api('status').then(x=>{aiOn=x.enabled;model=x.model;if(aiOn)display()}).catch(()=>toast('请检查本机服务。'));
