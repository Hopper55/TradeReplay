'use strict';
const http=require('node:http');
const Trade=require('./src/engine'),cases=require('./src/cases'),limits=require('./src/private');
const ai=require('./src/deepseek'),page=require('./src/page');
const {execFile}=require('node:child_process');
function create(transport=fetch) {
 let key=process.env.DEEPSEEK_API_KEY?.trim()||'',enabled=!!key;
 const html=page(false);
 const server=http.createServer(async(req,res)=>{
  const base='127.0.0.1:'+server.address().port;
  const send=(x,code=200,type='application/json')=>{
   res.writeHead(code,{'Content-Type':type+'; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY',
   'Content-Security-Policy':"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'"});
   res.end(type==='application/json'?JSON.stringify(x):x);
  };
  if(req.headers.host!==base)return send({},403);
  if(req.method==='GET'&&req.url==='/')return send(html,200,'text/html');
  if(req.method==='GET'&&req.url==='/api/status')return send({enabled,model:ai.model});
  if(req.method!=='POST'||req.headers.origin!=='http://'+base||req.headers['content-type']!=='application/json')return send({},403);
  try{
   let buf='';req.setEncoding('utf8');
   for await(const part of req){buf+=part;if(buf.length>24000)return send({},413)}
   const d=JSON.parse(buf);
   if(req.url==='/api/off'){enabled=false;key='';return send({enabled:false})}
   if(req.url==='/api/setup'){
    const k=String(d.key||'').trim();
    if(!/^[A-Za-z0-9_-]{12,240}$/.test(k))return send({error:'请确认密钥格式。'},400);
    const probe=await ai.invoke(k,'只输出 JSON 对象 {"ok":true}。',{test:'hello'},transport);
    if(probe.ok!==true)throw Error('模型返回格式异常');
    key=k;enabled=true;return send({enabled:true,model:ai.model});
   }
   if(!Object.hasOwn(cases,d.id)||!Trade.check(d.t))return send({},400);
   const c=cases[d.id],txt=String(d.text||'').slice(0,700),hist=(Array.isArray(d.history)?d.history:[]).slice(-4).map(s=>String(s).slice(0,300));
   if(req.url==='/api/scan'){
    if(!enabled)return send(Trade.interpret(c,txt,d.t));
    return send(await ai.scan(key,c,txt,d.t,hist,transport));
   }
   if(req.url==='/api/respond'){
    const v=d.intent==='offer'?Trade.judge(c,d.t,limits[c.id]):{kind:d.intent};
    if(!['ask','ok','chat','missing','over','stop'].includes(v.kind))return send({},400);
    const fixed=Trade.reply(c,v.kind,d.t);
    const result={...v,...fixed,via:'规则'};
    if(enabled&&v.kind!=='stop')try{
       const style=await ai.voice(key,c,txt,fixed,v.kind,hist,transport);
       result.via='DeepSeek';result.intro=style;
    }catch{result.fallback=true}
    return send(result);
   }
   return send({},404);
  }catch(e){return send({error:['密钥无效','账户余额不足','请求过于频繁','接口暂时不可用','无权调用模型','模型返回空内容','模型返回格式异常','模型未识别完整条款','模型或参数不受支持'].includes(e.message)?e.message:'请求未完成，请检查网络或重试'},502)}
 });
 return server;
}
if(require.main===module){
 const service=create();let port=Number(process.env.TR_PORT||3177);
 service.on('error',err=>{if(err.code==='EADDRINUSE'&&port<3199){service.listen(++port,'127.0.0.1');}else throw err});
 service.on('listening',()=>{
  const url='http://127.0.0.1:'+port+'/';
  console.log('TradeReplay   '+url+'\n按 Ctrl+C 结束本机服务。密钥仅在当前进程中使用。');
  if(process.platform==='win32'&&!process.argv.includes('--no-open'))execFile('rundll32.exe',['url.dll,FileProtocolHandler',url],{windowsHide:true},()=>{});
 });
 service.listen(port,'127.0.0.1');
}
module.exports={create};
