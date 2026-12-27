// All amounts are integer US cents. Buyer-only values stay in the server process in connected mode.
const CASES = {
 cup:{id:"cup",no:"01",sku:"TR-001",title:"保温杯出口订单",item:"真空保温杯",spec:"500 mL", unit:"只",qty:1000,
   destination:"西雅图",country:"美国",name:"Olivia Bennett",company:"Northbay Gifts",base:850,initial:1000,extra:60,fee:100000,goal:80000,
   add:"定制礼盒", basic:"普通包装",feeName:"整单运费",option:"运输方式",yes:"卖方包运",noFee:"买方自提",included:"含普通包装",orig:"普通包装，买方自提",
   en:"We can accept $10 per unit if you include custom gift boxes and cover shipping. If the launch goes well, we may order another 5,000 units next quarter.",
   zh:"我们可以接受每只 10 美元，前提是提供定制礼盒并承担运费。如果首发顺利，下季度我们可能再订 5,000 只。",
   ask:"请问你们有签约货代吗？如果自提，运费是多少？",accept:"可以，维持每只 10 美元，包含定制礼盒和运费。",alternative:"每只 10 美元含定制礼盒，由贵方安排货代并承担运费。",
   infoEN:"Yes, our freight partner can collect the goods for $800 in total. We do need the gift boxes. What unit price can you offer for pickup?",
   infoZH:"有的，我们的签约货代自提整单只收 800 美元。礼盒必须保留，自提的话你们能给什么单价？",
   askLabel:"询问货代",alternativeLabel:"改为买方自提",basicInfo:"买家尚未承诺追加采购。本次只计算首单，忽略税费、汇率及固定成本。"},
 bag:{id:"bag",no:"02",sku:"TR-002",title:"帆布袋加急订单",item:"棉质帆布袋",spec:"12 oz",unit:"个",qty:2000,
   destination:"伦敦",country:"英国",name:"Daniel Brooks",company:"Maple Retail",base:540,initial:640,extra:45,fee:130000,goal:80000,
   add:"加印标志",basic:"不加印",feeName:"整单加急费",option:"交付时间",yes:"7 天加急",noFee:"21 天常规",included:"含普通包装及常规交付",orig:"不加印，21 天常规交付",
   en:"Can you add our logo and deliver in seven days at the same price? We need the logo, but 21 days is fine if rush delivery costs extra. Our budget is $13,800.",
   zh:"能维持原价，加印标志并在 7 天内交货吗？标志必须保留，如果加急需加钱，我们也能接受原来的 21 天交期。总预算是 13,800 美元。",
   ask:"请问交期可以放宽到 21 天吗？",accept:"接受每个 6.40 美元，含加印标志，7 天交货。",alternative:"每个 6.40 美元含加印标志，按原来的 21 天交付。",
   infoEN:"We can keep the 21-day lead time if the logo is included. Please confirm your unit price.",
   infoZH:"如果保留标志，21 天交期可以接受。请确认单价。",
   askLabel:"询问交期",alternativeLabel:"恢复原交期",basicInfo:"本单有 7 天加急和 21 天常规两种交期。加急费按整单收取一次，忽略税费、汇率及固定成本。"}
};
if(typeof module!=='undefined')module.exports=CASES;
