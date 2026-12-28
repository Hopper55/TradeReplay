'use strict';
// Production entry point for a single Linux server or one Azure App Service instance.
const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),{isIP}=require('node:net');
const singleQuota=require('./src/single-quota');
const {quotaStore}=require('./src/quota');
const {createGateway}=require('./src/gateway');
const page=require('./src/page');

function clientIP(req,trust){
 const remote=req.socket.remoteAddress||'unknown';
 if(!trust)return remote;
 const last=String(req.headers['x-forwarded-for']||'').split(',').at(-1).trim();
 const ip=isIP(last)?last:last.replace(/^\[([^\]]+)\]:\d+$/,'$1').replace(/^(\d+\.\d+\.\d+\.\d+):\d+$/,'$1');
 return isIP(ip)?ip:remote;
}
function hosted({env=process.env,transport=fetch,clock=Date.now}={}){
 const azure=env.WEBSITE_HOSTNAME;
 const origin=env.TR_PUBLIC_ORIGIN||(azure?'https://'+azure:'');
 if(!origin||!origin.startsWith('https://')||new URL(origin).origin!==origin)
  throw Error('TR_PUBLIC_ORIGIN 应为 HTTPS 网站地址，不含路径和结尾斜线。');
 let quota;
 if(env.TR_QUOTA_BACKEND==='redis'){
  quota=quotaStore(env,fetch,clock);
 }else{
  const dir=env.TR_DATA_DIR||(azure?'/home/data/tradereplay':path.join(__dirname,'data'));
  fs.mkdirSync(dir,{recursive:true,mode:0o700});
  quota=singleQuota(path.join(dir,'usage.sqlite'),env,clock);
 }
 const gateway=createGateway({env,transport,quota,publicOrigin:origin,
  clientAddress:req=>clientIP(req,env.TR_TRUST_PROXY==='1'||!!azure)});
 const html=page(true,'self');
 const server=http.createServer({requestTimeout:15000,headersTimeout:10000},async(req,res)=>{
  res.setHeader('Cache-Control','no-store');
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('Referrer-Policy','no-referrer');
  res.setHeader('Content-Security-Policy',"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; font-src data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'");
  const end=(n,s='')=>{res.statusCode=n;res.end(s)};
  try{
   const url=req.url.split('?')[0];
   if(['GET','HEAD'].includes(req.method)){
    if(url==='/healthz')return end(200,'ok');
    if(url==='/'||url==='/index.html'){
     res.setHeader('Content-Type','text/html; charset=utf-8');
     return end(200,html);
    }
   }
   if(url!=='/api/trade')return end(404);
   if(req.method==='POST'){
    if(Number(req.headers['content-length'])>12000)return end(413);
    const parts=[];let size=0;
    for await(const chunk of req){
     size+=chunk.length;
     if(size>12000)return end(413);
     parts.push(chunk);
    }
    req.body=Buffer.concat(parts);
   }
   await gateway(req,res);
  }catch{if(!res.headersSent)end(500);else res.end()}
 });
 if(quota?.close)server.on('close',quota.close);
 return server;
}
if(require.main===module){
 const host=process.env.TR_BIND_HOST||(process.env.WEBSITE_HOSTNAME?'0.0.0.0':'127.0.0.1');
 const port=Number(process.env.PORT||8080);
 const app=hosted();
 app.listen(port,host,()=>console.log('TradeReplay v0.3  '+host+'  '+port));
 for(const signal of ['SIGTERM','SIGINT'])process.once(signal,()=>app.close());
}
module.exports={hosted,clientIP};
