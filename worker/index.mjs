import { DurableObject } from 'cloudflare:workers';
import { createHmac } from 'node:crypto';
import gateway from '../src/gateway.js';
import { reserve } from './quota.mjs';

export class ClassQuota extends DurableObject {
 async take(network,view){
  return reserve(this.ctx.storage,this.env,network,view);
 }
}

async function limitedBody(request){
 if(!request.body)return '';
 if(Number(request.headers.get('content-length'))>12000)return null;
 const reader=request.body.getReader(),decoder=new TextDecoder();
 let total=0,body='';
 try{
  for(;;){
   const {value,done}=await reader.read();
   if(done)return body+decoder.decode();
   total+=value.byteLength;
   if(total>12000){await reader.cancel();return null}
   body+=decoder.decode(value,{stream:true});
  }
 }finally{reader.releaseLock()}
}

export default {
 async fetch(request,env){
  const path=new URL(request.url).pathname;
  if(path==='/healthz'&&request.method==='GET')
   return Response.json({ok:true,version:'1.2.0'},{headers:{'Cache-Control':'no-store'}});
  if(path!=='/api/trade')return new Response('Not found',{status:404});
  const headers=Object.fromEntries(request.headers);
  let body='';
  if(request.method==='POST'){
   try{body=await limitedBody(request)}catch{return new Response(null,{status:400})}
   if(body===null)headers['content-length']='12001';
  }
  const out=new Headers();
  let response;
  const res={
   setHeader(name,value){out.set(name,value)},
   end(data){response=new Response(data??null,{status:this.statusCode,headers:out})}
  };
  const quota=async(address,view)=>{
   const day=Math.floor((Date.now()+28800000)/86400000);
   const network=createHmac('sha256',env.TR_ACCESS_CODE).update(day+'|'+address).digest('hex').slice(0,24);
   return env.CLASS_QUOTA.getByName('tradereplay').take(network,view);
  };
  const run=gateway.createGateway({env,quota,clientAddress:()=>headers['cf-connecting-ip']||'unknown'});
  await run({headers,body,method:request.method},res);
  return response;
 }
};
