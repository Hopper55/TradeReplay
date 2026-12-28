'use strict';
const http=require('node:http');
const Trade=require('./src/engine'),cases=require('./src/cases'),limits=require('./src/private');
const ai=require('./src/deepseek'),page=require('./src/page');
const {execFile}=require('node:child_process');
const MAX_BODY=24000;
const SECURITY_HEADERS={
 'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY',
 'Referrer-Policy':'same-origin',
 'Content-Security-Policy':"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; font-src data:; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'"
};
function envInt(name,fallback){const n=Number(process.env[name]);return Number.isFinite(n)&&n>0?Math.floor(n):fallback}
function makeConfig(opts={}){
 const publicMode=opts.publicMode===true; // Production uses the authenticated gateway.
 const allowedOrigins=(opts.allowedOrigins||String(process.env.TR_ALLOWED_ORIGINS||'').split(',')).map(s=>String(s).trim().replace(/\/+$/,'')).filter(Boolean);
 return {
  publicMode,allowedOrigins,
  envKey:opts.key!==undefined?String(opts.key||'').trim():String(process.env.DEEPSEEK_API_KEY||'').trim(),
  maxCalls:opts.maxCalls||envInt('TR_MAX_CALLS',publicMode?2000:5000),
  rateLimit:opts.rateLimit||envInt('TR_RATE_LIMIT',publicMode?40:240),
  windowMs:opts.windowMs||envInt('TR_RATE_WINDOW_MS',60*60*1000)
 };
}
function createHandler(transport=fetch,opts={}){
 const cfg=makeConfig(opts);
 let key=cfg.envKey,enabled=!!key,totalCalls=0;
 const hits=new Map();
 const html=page(false);
 const hostOf=req=>String(req.headers['x-forwarded-host']||req.headers.host||'').split(',')[0].trim();
 const isLoopback=host=>/^(?:127\.0\.0\.1|localhost|\[::1\])(?::\d+)?$/i.test(host);
 function originOK(req){
  const origin=String(req.headers.origin||'');
  if(!origin)return false;
  if(cfg.publicMode){
   if(cfg.allowedOrigins.length)return cfg.allowedOrigins.includes(origin);
   const host=hostOf(req);
   return !!host&&(origin==='https://'+host||origin==='http://'+host);
  }
  const host=String(req.headers.host||'');
  return isLoopback(host)&&(origin==='http://'+host||origin==='https://'+host);
 }
 function clientIP(req){
  if(cfg.publicMode){
   const f=String(req.headers['x-forwarded-for']||'').split(',')[0].trim();
   if(f)return f;
  }
  return req.socket?.remoteAddress||'unknown';
 }
 function consume(ip){
  if(totalCalls>=cfg.maxCalls)return {ok:false,reason:'budget'};
  const now=Date.now();let h=hits.get(ip);
  if(!h||now>=h.reset){h={count:0,reset:now+cfg.windowMs};hits.set(ip,h)}
  if(h.count>=cfg.rateLimit)return {ok:false,reason:'rate'};
  h.count++;totalCalls++;
  if(hits.size>5000){for(const [k,v] of hits)if(now>=v.reset)hits.delete(k)}
  return {ok:true,reason:''};
 }
 function send(res,body,code=200,type='application/json'){
  const raw=type==='application/json'?JSON.stringify(body):body;
  res.writeHead(code,{...SECURITY_HEADERS,'Content-Type':type+'; charset=utf-8','Content-Length':Buffer.byteLength(raw)});
  res.end(raw);
 }
 async function readJson(req,res){
  // Serverless platforms (e.g. Vercel) may pre-parse the JSON body into req.body.
  if(req.body!==undefined&&req.body!==null){
   let d=req.body,size=0;
   try{
    if(Buffer.isBuffer(d)){size=d.length;d=JSON.parse(d.toString('utf8')||'{}')}
    else if(typeof d==='string'){size=Buffer.byteLength(d);d=JSON.parse(d||'{}')}
    else size=Buffer.byteLength(JSON.stringify(d));
   }catch{send(res,{error:'请求格式有误。'},400);return null}
   if(size>MAX_BODY){send(res,{error:'请求内容过长。'},413);return null}
   if(!d||typeof d!=='object'||Array.isArray(d)){send(res,{error:'请求格式有误。'},400);return null}
   return d;
  }
  let size=0,buf='';req.setEncoding('utf8');
  for await(const part of req){size+=Buffer.byteLength(part);if(size>MAX_BODY){send(res,{error:'请求内容过长。'},413);return null}buf+=part}
  try{const d=JSON.parse(buf||'{}');if(!d||typeof d!=='object'||Array.isArray(d))throw Error();return d}catch{send(res,{error:'请求格式有误。'},400);return null}
 }
 return async function handler(req,res){
  const url=String(req.url||'/').split('?')[0];
  if(!cfg.publicMode&&!isLoopback(String(req.headers.host||'')))return send(res,{},403);
  if(req.method==='GET'){
   if(url==='/'||url==='/index.html')return send(res,html,200,'text/html');
   if(url==='/healthz')return send(res,{ok:true});
   if(url==='/api/status')return send(res,{enabled,model:ai.model,mode:cfg.publicMode?'cloud':'local',public:cfg.publicMode});
   return send(res,{},404);
  }
  if(req.method!=='POST')return send(res,{},403);
  if(!originOK(req))return send(res,{error:'仅接受来自本页面同源的请求。'},403);
  if(String(req.headers['content-type']||'').split(';')[0].trim().toLowerCase()!=='application/json')return send(res,{error:'请使用 JSON 请求。'},415);
  const d=await readJson(req,res);if(!d)return;
  try{
   if(url==='/api/off'){
    if(cfg.publicMode)return send(res,{error:'线上模式由服务端环境变量管理。'},403);
    enabled=false;key='';return send(res,{enabled:false});
   }
   if(url==='/api/setup'){
    if(cfg.publicMode)return send(res,{error:'线上模式不接受浏览器提交密钥。'},403);
    const k=String(d.key||'').trim();
    if(!/^[A-Za-z0-9_-]{12,240}$/.test(k))return send(res,{error:'请确认密钥格式。'},400);
    const probe=await ai.invoke(k,'只输出 JSON 对象 {"ok":true}。',{test:'hello'},transport);
    if(probe.ok!==true)throw Error('模型返回格式异常');
    key=k;enabled=true;return send(res,{enabled:true,model:ai.model,mode:'local'});
   }
   if(url!=='/api/scan'&&url!=='/api/respond')return send(res,{},404);
   if(!Object.hasOwn(cases,d.id)||!Trade.check(d.t))return send(res,{error:'订单参数有误。'},400);
   const c=cases[d.id],txt=String(d.text||'').slice(0,700);
   const hist=(Array.isArray(d.history)?d.history:[]).slice(-4).map(s=>String(s).slice(0,300));
   if(url==='/api/scan'){
    if(!enabled)return send(res,Trade.interpret(c,txt,d.t));
    if(!consume(clientIP(req)).ok)return send(res,{...Trade.interpret(c,txt,d.t),fallback:true,fallbackReason:'limit'});
    try{return send(res,await ai.scan(key,c,txt,d.t,hist,transport))}
    catch{return send(res,{...Trade.interpret(c,txt,d.t),fallback:true,fallbackReason:'model'})}
   }
   if(!['ask','offer','chat','stop'].includes(d.intent))return send(res,{error:'意图参数有误。'},400);
   const v=d.intent==='offer'?Trade.judge(c,d.t,limits[c.id]):{kind:d.intent};
   if(!['ask','ok','chat','missing','over','stop'].includes(v.kind))return send(res,{},400);
   const fixed=Trade.reply(c,v.kind,d.t);
   const result={...v,...fixed,via:'规则'};
   if(enabled&&v.kind!=='stop'){
    if(!consume(clientIP(req)).ok){result.fallback=true;result.fallbackReason='limit'}
    else try{
     const style=await ai.voice(key,c,txt,fixed,v.kind,hist,transport);
     result.via='DeepSeek';result.intro=style;
    }catch{result.fallback=true;result.fallbackReason='model'}
   }
   return send(res,result);
  }catch(e){
   return send(res,{error:['密钥无效','账户余额不足','请求过于频繁','接口暂时不可用','无权调用模型','模型返回空内容','模型返回格式异常','模型未识别完整条款','模型或参数不受支持'].includes(e.message)?e.message:'请求未完成，请检查网络或重试'},502);
  }
 };
}
function create(transport=fetch,opts={}){
 const handler=createHandler(transport,opts),server=http.createServer(handler);
 server.handler=handler;
 return server;
}
const defaultConfig=makeConfig();
const handler=createHandler(fetch,defaultConfig);
if(require.main===module){
 const publicMode=defaultConfig.publicMode;
 const host='127.0.0.1';
 let port=Number(process.env.PORT||process.env.TR_PORT||3177);
 const service=create();
 const listen=p=>service.listen(p,host);
 service.on('error',err=>{if(!publicMode&&err.code==='EADDRINUSE'&&port<3199){listen(++port)}else throw err});
 service.on('listening',()=>{
  const shown=host==='0.0.0.0'?'127.0.0.1':host;
  const url='http://'+shown+':'+port+'/';
  console.log('TradeReplay   '+url+'\n模式：'+(publicMode?'线上服务（AI 由服务端环境变量管理）':'本机模式（可填自己的 Key）')+'\n按 Ctrl+C 结束服务。');
  if(!publicMode&&!process.argv.includes('--no-open')){
   if(process.platform==='win32')execFile('rundll32.exe',['url.dll,FileProtocolHandler',url],{windowsHide:true},()=>{});
   else if(process.platform==='darwin')execFile('open',[url],()=>{});
  }
 });
 listen(port);
}
module.exports={create,createHandler,handler,makeConfig};
