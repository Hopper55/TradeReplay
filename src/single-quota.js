'use strict';
const {DatabaseSync}=require('node:sqlite');
const {createHmac}=require('node:crypto');
const {positive}=require('./quota');

// One server with a persistent local volume. No conversation text is written to this database.
function singleQuota(file,env,clock=Date.now){
 const daily=positive(env.TR_DAILY_LIMIT,300,100000);
 const minute=positive(env.TR_MINUTE_LIMIT,30,1000);
 if(!daily||!minute)throw Error('请检查 TR_DAILY_LIMIT 和 TR_MINUTE_LIMIT，必须为有效正整数。');
 const db=new DatabaseSync(file,{timeout:2500});
 db.exec('CREATE TABLE IF NOT EXISTS counters (id TEXT PRIMARY KEY, count INTEGER NOT NULL, expires INTEGER NOT NULL)');
 const read=db.prepare('SELECT count FROM counters WHERE id=?');
 const bump=db.prepare('INSERT INTO counters VALUES (?,1,?) ON CONFLICT(id) DO UPDATE SET count=count+1');
 const purge=db.prepare('DELETE FROM counters WHERE expires<=?');
 function reserve(address,view=false){
  const now=clock(),day=Math.floor((now+28800000)/86400000),slot=Math.floor(now/60000);
  const tag=createHmac('sha256',env.TR_ACCESS_CODE).update(day+'|'+address).digest('hex').slice(0,24);
  const bucket='day:'+day,window='net:'+slot+':'+tag;
  db.exec('BEGIN IMMEDIATE');
  try{
   purge.run(now);
   let remaining=Math.max(0,daily-(read.get(bucket)?.count||0));
   let reason=remaining?'':'day';
   if(!view&&!reason){
    if((read.get(window)?.count||0)>=minute)reason='minute';
    else{
     bump.run(bucket,(day+1)*86400000-28800000);
     bump.run(window,(slot+1)*60000);
     remaining--;
    }
   }
   db.exec('COMMIT');
   return {reason,remaining,daily};
  }catch(e){db.exec('ROLLBACK');throw e}
 }
 reserve.close=()=>db.close();
 return reserve;
}
module.exports=singleQuota;
