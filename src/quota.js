'use strict';
const {createHmac}=require('node:crypto');

// One atomic reservation BEFORE each model request, shared by all function instances.
// A burst from one network does not consume another network's daily allowance.
const reserveScript=[
 "local used=tonumber(redis.call('GET',KEYS[1]) or '0')",
 "if used>=tonumber(ARGV[1]) then return {-1,0} end",
 "local left=tonumber(ARGV[1])-used",
 "if ARGV[3]=='view' then return {1,left} end",
 "local burst=tonumber(redis.call('GET',KEYS[2]) or '0')",
 "if burst>=tonumber(ARGV[2]) then return {-2,left} end",
 "redis.call('INCR',KEYS[1])",
 "redis.call('EXPIRE',KEYS[1],90000)",
 "redis.call('INCR',KEYS[2])",
 "redis.call('EXPIRE',KEYS[2],120)",
 "return {1,left-1}"
].join('\n');

function positive(raw, fallback, max){
 if(raw===undefined)return fallback;
 const n=Number(raw);
 return Number.isSafeInteger(n)&&n>0&&n<=max?n:0;
}
function quotaStore(env,transport=fetch,clock=Date.now){
 const url=env.UPSTASH_REDIS_REST_URL||env.KV_REST_API_URL||'';
 const token=env.UPSTASH_REDIS_REST_TOKEN||env.KV_REST_API_TOKEN;
 const daily=positive(env.TR_DAILY_LIMIT,300,100000);
 const minute=positive(env.TR_MINUTE_LIMIT,30,1000);
 if(!daily||!minute||!token||!/^https:\/\/[a-z0-9-]+(?:\.[a-z0-9-]+)*\.upstash\.io\/?$/i.test(url))return null;
 return async (address,view=false)=>{
  const time=clock();
  const day=Math.floor((time+8*3600000)/86400000);
  const network=createHmac('sha256',token).update(day+'|'+address).digest('hex').slice(0,24);
  const prefix='tr:{v03-'+day+'}:';
  const cmd=['EVAL',reserveScript,'2',prefix+'day',prefix+Math.floor(time/60000)+':'+network,
   String(daily),String(minute),view?'view':'take'];
  const response=await transport(url,{method:'POST',redirect:'error',signal:AbortSignal.timeout(3200),
   headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify(cmd)});
  if(!response.ok)throw Error('quota');
  const value=(await response.json()).result;
  if(!Array.isArray(value)||![1,-1,-2].includes(value[0])||!Number.isInteger(value[1])||value[1]<0||value[1]>daily)throw Error('quota');
  return {reason:value[0]===-1?'day':value[0]===-2?'minute':'',remaining:value[1],daily};
 };
}
module.exports={quotaStore,positive};
