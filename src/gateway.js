'use strict';
const {timingSafeEqual}=require('node:crypto');
const Trade=require('./engine'),cases=require('./cases'),limits=require('./private');
const ai=require('./deepseek'),{quotaStore}=require('./quota');

function accessOK(input,code){
 const a=Buffer.from(input||''),b=Buffer.from('Bearer '+code);
 return a.length===b.length&&timingSafeEqual(a,b);
}
function parseTurn(d){
 if(!['scan','respond'].includes(d.op)||typeof d.id!=='string'||!Object.hasOwn(cases,d.id)||!Trade.check(d.t))return null;
 if(typeof d.text!=='string'||!d.text.trim()||d.text.length>800||!Array.isArray(d.history)||d.history.length>4||
    d.history.some(s=>typeof s!=='string'||s.length>300))return null;
 if(d.op==='respond'&&!['offer','ask','chat'].includes(d.intent))return null;
 // Reconstruct, never forward arbitrary payload fields or an endpoint provided by the browser.
 const {p,add,fee}=d.t;
 return {c:cases[d.id],text:d.text.trim(),t:{p,add,fee},history:d.history};
}

function createGateway({env=process.env,transport=fetch,quota=quotaStore(env),publicOrigin,clientAddress}={}){
 const key=env.DEEPSEEK_API_KEY?.trim(),code=env.TR_ACCESS_CODE?.trim();
 const origins=new Set(['https://hopper55.github.io']);
 if(publicOrigin)origins.add(publicOrigin);
 for(const host of [env.VERCEL_URL,env.VERCEL_PROJECT_PRODUCTION_URL]){
  if(host&&/^[a-z0-9-]+\.vercel\.app$/i.test(host))origins.add('https://'+host);
 }
 return async function gateway(req,res){
  const origin=req.headers.origin;
  const send=(status,data)=>{
   res.statusCode=status;
   res.setHeader('Content-Type','application/json; charset=utf-8');
   res.end(status===204?undefined:JSON.stringify(data));
  };
  res.setHeader('Cache-Control','private, no-store');
  res.setHeader('Vary','Origin');
  res.setHeader('X-Content-Type-Options','nosniff');
  if(!origins.has(origin))return send(403,{error:'来源未获允许。'});
  res.setHeader('Access-Control-Allow-Origin',origin);
  res.setHeader('Access-Control-Allow-Methods','POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers','Content-Type, Authorization');
  res.setHeader('Access-Control-Max-Age','600');
  if(req.method==='OPTIONS')return send(204);
  if(req.method!=='POST')return send(405,{error:'仅接受 POST。'});
  if(!/^application\/json(?:;|$)/i.test(req.headers['content-type']||''))return send(415,{error:'请求格式错误。'});
  if(!code||!/^TR-[A-Za-z0-9_-]{12,80}$/.test(code))return send(503,{error:'尚未开放 AI 体验，请先使用规则模式。'});
  if(!accessOK(req.headers.authorization,code))return send(401,{error:'体验码无效，请向组织者确认。'});
  if(!key||!quota)return send(503,{error:'云端配置尚未完成，请先使用规则模式。'});
  let d;
  try{
   if(Number(req.headers['content-length'])>12000)return send(413,{error:'内容过长。'});
   d=req.body;
   if(Buffer.isBuffer(d))d=d.toString('utf8');
   if(typeof d==='string')d=JSON.parse(d);
   if(!d||typeof d!=='object'||Array.isArray(d)||Buffer.byteLength(JSON.stringify(d))>12000)throw Error();
  }catch{return send(400,{error:'请求格式不正确。'})}
  const view=d.op==='connect',turn=view?null:parseTurn(d);
  if(!view&&!turn)return send(400,{error:'请核对案例、回复和报价。'});
  const ip=clientAddress?clientAddress(req):String(req.headers['x-vercel-forwarded-for']||req.headers['x-forwarded-for']||req.socket?.remoteAddress||'unknown').split(',')[0].trim().slice(0,80);
  let usage;
  try{usage=await quota(ip,view)}
  catch{return send(503,{error:'无法核对额度，已暂停模型调用。'})}
  if(usage.reason)return send(429,{error:usage.reason==='day'?'今日共享额度已用完，北京时间零点恢复。':'当前网络请求较多，请稍后再试。',usage});
  if(view)return send(200,{model:ai.model,usage});
  const {c,text,t,history}=turn;
  const unavailable=()=>send(502,{error:'AI 暂时无法回复，请使用规则模式。',usage});
  if(d.op==='scan'){
   try{return send(200,{...await ai.scan(key,c,text,t,history,transport),usage})}
   catch{return unavailable()}
  }
  // Only the opener is optional. The decision always comes from the checked terms.
  const kind=d.intent==='offer'?Trade.judge(c,t,limits[c.id]).kind:d.intent;
  try{
   const intro=await ai.voice(key,c,text,Trade.reply(c,kind,t),kind,history,transport);
   return send(200,{kind,intro,via:'DeepSeek',usage});
  }catch(e){
   if(e instanceof ai.InvalidOutput)return send(200,{kind,via:'规则',fallback:true,fallbackReason:'output',usage});
   return unavailable();
  }
 };
}
module.exports={createGateway};
