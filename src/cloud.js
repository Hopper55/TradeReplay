'use strict';
// Only the deployed web app can opt in. The downloaded file stays fully offline.
function createBuyerClient(endpoint,transport=fetch){
 let access='',usage=null;
 const request=async(op,packet,code)=>{
  let res,data;
  try{
   res=await transport(endpoint,{method:'POST',cache:'no-store',credentials:'omit',redirect:'error',
    signal:AbortSignal.timeout(op==='connect'?8000:23000),
    headers:{'Content-Type':'application/json',Authorization:'Bearer '+code},
    body:JSON.stringify({...packet,op})});
   data=await res.json();
  }catch{throw Error('云端连接超时或网络不可用。')}
  if(!res.ok)throw Error(typeof data?.error==='string'?data.error.slice(0,90):'AI 服务暂不可用。');
  if(!Number.isInteger(data?.usage?.remaining)||data.usage.remaining<0||!Number.isInteger(data.usage.daily))throw Error('未能核对云端额度。');
  usage=data.usage;
  return data;
 };
 return {
  get usage(){return usage},
  async connect(code){
   if(!/^TR-[A-Za-z0-9_-]{12,80}$/.test(code))throw Error('请填写以 TR- 开头的课堂体验码，勿填写 API 密钥。');
   const r=await request('connect',{},code);
   if(!r.model||!usage.remaining)throw Error('今日 AI 体验额度已用完。');
   access=code;
   return String(r.model);
  },
  disconnect(){access='';usage=null},
  async call(op,packet){
   if(!access)throw Error('请先开启 AI 买家。');
   if(usage.remaining===0)throw Error('今日共享额度已用完，北京时间零点恢复。');
   const {id,t,text,history,intent}=packet;
   return request(op,{id,t,text:text.slice(0,800),history:history.slice(-4).map(s=>s.slice(0,300)),intent},access);
  }
 };
}
if(typeof module!=='undefined')module.exports=createBuyerClient;
