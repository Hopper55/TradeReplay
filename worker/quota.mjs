// One named SQLite-backed Durable Object serializes the whole class's reservations.
// Only a daily count and the current minute's pseudonymous network counts are stored.
export async function reserve(storage,env,network,view,clock=Date.now){
 const daily=Number(env.TR_DAILY_LIMIT),burst=Number(env.TR_MINUTE_LIMIT);
 if(!Number.isSafeInteger(daily)||daily<1||daily>10000||
    !Number.isSafeInteger(burst)||burst<1||burst>1000||
    !/^[0-9a-f]{24}$/.test(network))throw Error('Invalid quota');
 return storage.transaction(async txn=>{
  const time=clock(),day=Math.floor((time+28800000)/86400000),minute=Math.floor(time/60000);
  let row=await txn.get('usage');
  if(!row||row.day!==day)row={day,used:0};
  if(row.minute!==minute){row.minute=minute;row.networks={}}
  const remaining=Math.max(0,daily-row.used);
  if(!remaining)return {daily,remaining,reason:'day'};
  if(view)return {daily,remaining};
  const used=row.networks[network]||0;
  if(used>=burst)return {daily,remaining,reason:'minute'};
  row.networks[network]=used+1;
  row.used++;
  await txn.put('usage',row);
  return {daily,remaining:remaining-1};
 });
}
