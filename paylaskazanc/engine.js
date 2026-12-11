// All amounts are integer kuruş. No real payment is performed.
const PK = (function engine(){
const fail=m=>{throw Error(m)};
const check=(v,m)=>{if(!v)fail(m)};
function quote(price,discount,months=1){check(Number.isSafeInteger(price)&&price>=100&&price<=1000000000,'Geçersiz fiyat');check(Number.isInteger(discount)&&discount>=1&&discount<=90,'Geçersiz indirim');check([1,3,6].includes(months),'Geçersiz vade');const saving=Math.round(price*discount/100),earn=Math.round(saving*20/100),fee=Math.round(saving*10/100),cost=price-saving,total=cost+earn+fee,net=price-total;const payments=Array.from({length:months},(_,i)=>Math.floor(total/months)+(i<total%months?1:0));return{price,saving,earn,fee,cost,total,net,payments}}
function transition(order,actor,action){const roles={cancel:['reserved','buyer','cancelled'],approve:['reserved','system','authorized'],ship:['authorized','seller','shipped'],deliver:['shipped','buyer','delivered'],dispute:['shipped','buyer','disputed'],return_request:['delivered','buyer','disputed'],seller_cancel:['authorized','seller','disputed'],buyer_cancel:['authorized','buyer','disputed'],release:['delivered','system','completed'],refund:['disputed','system','refunded']};const r=roles[action];check(r&&order.status===r[0]&&actor===r[1],'İşlem izni yok');return {...order,status:r[2]}}
return {quote,transition}})();
if(typeof module!=='undefined')module.exports=PK;
