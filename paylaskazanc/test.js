'use strict';
const PK=require('./engine.js'), M=require('./demo-model.js');
const regression=function regression(PK,M){
let count=0;
const assert=(condition,message)=>{if(!condition)throw Error(message);count++};
function rejects(f){let rejected=false;try{f()}catch{rejected=true}assert(rejected,'Expected rejection')}
for(const p of [100,101,12345,5000000,999999999,1000000000])for(let d=1;d<=90;d++)for(const m of [1,3,6]){const q=PK.quote(p,d,m);assert(q.cost+q.earn+q.fee===q.total&&q.total+q.net===p&&q.payments.reduce((a,b)=>a+b,0)===q.total&&q.net>=0&&Math.max(...q.payments)-Math.min(...q.payments)<=1,'Pricing invariant')}
for(const a of [[99,10,1],[100,0,1],[100,91,1],[100,10,12],[NaN,10,1],[100.1,10,1]])rejects(()=>PK.quote(...a));
for(const [s,a,x] of [['reserved','seller','approve'],['reserved','buyer','release'],['completed','system','release'],['shipped','seller','deliver']])rejects(()=>PK.transition({status:s},a,x));
let s=M.initial();const r=M.request(s,'buyer',{name:'Test ürün',category:'Spor',price:M.price('1234,56'),url:'https://example.com/product'},'r4',1);
assert(r.price===123456,'Price parsing');rejects(()=>M.offer(s,'buyer','r4',{source:'Test',discount:20,permission:true},'o4',2));rejects(()=>M.offer(s,'seller1','r4',{source:'Test',discount:20,permission:false},'o4',2));M.offer(s,'seller1','r4',{source:'Test',discount:20,permission:true},'o4',2);rejects(()=>M.offer(s,'seller1','r4',{source:'Test',discount:10,permission:true},'o5',2));rejects(()=>M.reserve(s,'seller2','o4',3,'z1',3));
let z=M.reserve(s,'buyer','o4',3,'z1',3);assert(z.status==='reserved'&&r.status==='reserved','Reservation');rejects(()=>M.reserve(s,'buyer','o4',3,'z2',4));rejects(()=>M.cancel(s,'buyer','r4',4));rejects(()=>M.step(s,'buyer','z1','approve',4));M.step(s,'system','z1','approve',4);M.step(s,'seller1','z1','ship',5);rejects(()=>M.step(s,'seller2','z1','deliver',5));M.step(s,'buyer','z1','deliver',6);M.step(s,'system','z1','release',7);assert(z.status==='completed','Completed');rejects(()=>M.step(s,'system','z1','release',8));
for(const x of ['0','1.234','-10','1e5','abc','10000001'])rejects(()=>M.price(x));for(const url of ['javascript:alert(1)','https://evil.test@foo.test','http://example.com'])rejects(()=>M.request(s,'buyer',{name:'Test',category:'Spor',price:100,url},'r5',1));
s=M.initial();z=M.reserve(s,'buyer','o1',1,'z2',1);assert(s.offers.find(x=>x.id==='o2').status==='rejected','Other offers rejected');M.step(s,'system','z2','approve',2);M.step(s,'seller1','z2','ship',3);M.step(s,'buyer','z2','dispute',4);M.step(s,'system','z2','refund',5);assert(z.status==='refunded','Refund');
s=M.initial();M.withdraw(s,'seller1','o1',1);rejects(()=>M.reserve(s,'buyer','o1',1,'z3',2));M.cancel(s,'buyer','r1',3);assert(s.offers.find(x=>x.id==='o2').status==='rejected','Cancel request');
s=M.initial();z=M.reserve(s,'buyer','o1',1,'z4',1);M.step(s,'buyer','z4','cancel',2);assert(z.status==='cancelled','Cancel reservation');
for(const action of ['buyer_cancel','seller_cancel','return_request']){s=M.initial();z=M.reserve(s,'buyer','o1',3,'z5',1);M.step(s,'system','z5','approve',2);if(action==='return_request'){M.step(s,'seller1','z5','ship',3);M.step(s,'buyer','z5','deliver',4)}M.step(s,action==='seller_cancel'?'seller1':'buyer','z5',action,5);assert(z.status==='disputed','Cancellation or return');M.step(s,'system','z5','refund',6);assert(z.status==='refunded','Simulated refund')}
return count;
};
console.log('PASS: '+regression(PK,M)+' regression assertions');
