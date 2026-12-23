const {test}=require('node:test');
const assert=require('node:assert/strict');
const P=require('../dist/pa.js');
const day='2026-12-21';
const farm=()=>({expenses:[{date:day,amount:500},{date:'2026-12-20',amount:20}],sales:[{date:day,price:50,quantity:3}],
  observations:[{date:day,id:1,history:[]},{date:day,id:2,history:[{}]}],
  tasks:[['pump','08:00',60],['pump','08:30',60],['labour','11:00',90],['owner','15:00',30]]
   .map(([resource,time,duration],i)=>({id:i+1,kind:resource==='pump'?'irrigation':'other',resource,priority:i+1,date:day,time,duration,done:false}))});
test('initial overlap is detected on load and preview cannot mutate the farm',()=>{
 const f=farm(),copy=structuredClone(f),d=P.daily(f,day);
 assert.equal(d.clashes.length,1);assert.equal(d.changes[0].after,'09:00');
 assert.deepEqual(P.daily(f,day,['power']).rows.filter(r=>r.task.resource==='pump').map(r=>r.after),['14:00','15:00']);
 assert.deepEqual(f,copy);
});
test('approval persists, does not duplicate and never changes completed tasks',()=>{
 const f=farm();f.tasks[2].done=true;
 const before=structuredClone(f.tasks[2]);
 assert.equal(P.accept(f,day,['power','labour']).length,2);assert.deepEqual(f.tasks[2],before);
 const d=P.daily(JSON.parse(JSON.stringify(f)),day);
 assert.equal(d.clashes.length,0);assert.equal(d.pending,false);assert.equal(d.done.length,1);
 assert.deepEqual(P.accept(f,day,d.conditions),[]);
});
test('combined holds survive reload, clearing them reuses the approved power rule',()=>{
 const f=farm();P.accept(f,day,['power','labour','rain']);
 assert.equal(P.daily(f,day).busy.length,1);
 assert.equal(P.daily(f,day).pending,false);
 P.accept(f,day,['power']);
 assert.equal(f.tasks[0].time,'14:00');assert.equal(f.tasks[1].time,'15:00');assert.equal(f.tasks[2].reviewFlag,undefined);
 P.accept(f,day,[]);assert.equal(f.tasks[1].time,'09:00');
});
test('same worker cannot be double booked across tools',()=>{
 const f=farm();f.tasks[1].assignee='Asha';f.tasks[3].assignee='ASHA';P.accept(f,day,['power']);
 assert.equal(f.tasks[3].time,'16:00'); assert.equal(P.daily(f,day).clashes.length,0);
});
test('daily report and follow-ups use the right records',()=>{
 const d=P.daily(farm(),day);assert.deepEqual(d.totals,{spent:500,revenue:150,net:-350});
 assert.deepEqual(d.followUps.map(x=>x.id),[1]);
});
test('commands support Marathi, Roman Marathi and English',()=>{
 for(const q of ['कांद्यासाठी ₹५०० मजुरी नोंदव','Add ₹500 onion labour','kanda majuri 500']){
   assert.deepEqual(P.command(q),{type:'expense',amount:500,category:'labour',crop:'onion'});
 }
 for(const q of ['सकाळी वीज नाही','Morning power cut','aaj light nahi'])assert.deepEqual(P.command(q),{type:'plan',conditions:['power']});
 assert.deepEqual(P.command('मजूर नाहीत आणि पाऊस आला').conditions,['rain','labour']);
 assert.equal(P.command('काम सोपवायचं आहे').type,'delegate');
 assert.equal(P.command('खर्च किती?').type,'question');
 assert.equal(P.command('खत २०० आणि ३०० खर्च नोंदव').amount,null);
});
