const {test}=require('node:test');
const assert=require('node:assert/strict');
const C=require('../dist/core.js');
const task=(id,time,duration=60,resource='pump')=>({id,time,duration,resource,date:'2026-12-21',kind:'irrigation',priority:Number(id),done:false});
test('shared pump activities no longer overlap after a plan is accepted',()=>{
 const input=[task('1','08:00'),task('2','08:30'),task('3','09:00')];
 assert.equal(C.conflicts(input),2);
 const result=C.plan(input);
 assert.deepEqual(result.map(x=>x.plannedTime),['08:00','09:00','10:00']);
 assert.equal(C.conflicts(result.map(x=>({...x,time:x.plannedTime}))),0);
 assert.equal(input[1].time,'08:30','proposal must not mutate the original schedule');
});
test('a power outage constrains all pump jobs to afternoon availability',()=>{
 const result=C.plan([task('1','08:00'),task('2','08:30')],'power');
 assert.deepEqual(result.map(x=>x.plannedTime),['14:00','15:00']);
 assert.ok(result.every(x=>x.reason==='power'));
});
test('insufficient time is flagged instead of generating an impossible schedule',()=>{
 const result=C.plan([task('1','08:00',240),task('2','08:00',60)],'power');
 assert.equal(result[0].plannedTime,'14:00');
 assert.equal(result[1].plannedTime,null);
 assert.equal(result[1].reason,'capacity');
});
test('rain requires farmer review and does not silently postpone irrigation',()=>{
 const input=[task('1','08:00')];const [result]=C.plan(input,'rain');
 assert.equal(result.planStatus,'review');assert.equal(result.plannedTime,null);
 assert.equal(input[0].time,'08:00');
});
test('completed activities are preserved and not rescheduled',()=>{
 const input=[{...task('1','08:00'),done:true},task('2','08:30')];
 assert.deepEqual(C.plan(input,'power').map(x=>x.id),['2']);
});
test('market ranking uses retained amount rather than highest quoted price',()=>{
 const markets=[{id:'near',price:1700,distance:18},{id:'middle',price:2000,distance:160},{id:'far',price:2100,distance:230}];
 const result=C.marketReturns(markets,10,15,2);
 assert.equal(result[0].id,'middle');assert.equal(result[0].net,17200);
 assert.equal(result.find(x=>x.id==='far').net,17130);
 assert.deepEqual(C.marketReturns(markets,-1,15,2),[]);
 assert.deepEqual(C.marketReturns(markets,10,Infinity,2),[]);
 assert.deepEqual(C.marketReturns(markets,10,15,101),[]);
});
test('crop-specific ledger does not mix expenses or sales from another plot',()=>{
 const es=[{plotId:'a',amount:1200},{plotId:'b',amount:2400}];
 const ss=[{plotId:'a',quantity:10,price:2000},{plotId:'b',quantity:5,price:1000}];
 assert.deepEqual(C.totals(es,ss,'a'),{spent:1200,revenue:20000,net:18800});
 assert.equal(C.number('१,२००'),1200);
 assert.equal(C.csvCell('=1+1'),'"\'=1+1"');
});
