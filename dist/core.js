(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.KrishiCore=api;})(typeof window!=='undefined'?window:globalThis,function(){
 'use strict';
 function number(value){return Number(String(value??'').replace(/[०-९]/g,d=>'०१२३४५६७८९'.indexOf(d)).replace(/,/g,''));}
 function minutes(time){const a=String(time).split(':').map(Number);return a[0]*60+a[1];}
 function clock(value){return String(Math.floor(value/60)).padStart(2,'0')+':'+String(value%60).padStart(2,'0');}
 function totals(expenses,sales,plotId){const es=expenses.filter(e=>!plotId||e.plotId===plotId);const ss=sales.filter(s=>!plotId||s.plotId===plotId);const spent=es.reduce((n,e)=>n+number(e.amount),0);const revenue=ss.reduce((n,s)=>n+number(s.quantity)*number(s.price),0);return{spent,revenue,net:revenue-spent};}
 function marketReturns(markets,quantity,freight,commission){const q=number(quantity),f=number(freight),c=number(commission);if(!Number.isFinite(q)||q<=0||q>100000||!Number.isFinite(f)||f<0||f>10000||!Number.isFinite(c)||c<0||c>100)return[];return markets.map(m=>{const gross=m.price*q;const transport=m.distance*f;const fee=gross*c/100;return{...m,gross,transport,fee,net:gross-transport-fee};}).sort((a,b)=>b.net-a.net);}
 function conflicts(tasks){const active=tasks.filter(t=>!t.done);let count=0;for(let i=0;i<active.length;i++)for(let j=i+1;j<active.length;j++){const a=active[i],b=active[j];if(a.resource===b.resource&&a.date===b.date&&minutes(a.time)<minutes(b.time)+b.duration&&minutes(b.time)<minutes(a.time)+a.duration)count++;}return count;}
 function plan(tasks,scenario='normal'){
  const planned=[];const reserved={};
  const active=Array.isArray(scenario)?scenario:[scenario];
  const sorted=tasks.filter(t=>!t.done).slice().sort((a,b)=>(a.priority??5)-(b.priority??5)||minutes(a.time)-minutes(b.time));
  for(const task of sorted){
   if(active.includes('rain')&&task.kind==='irrigation'){planned.push({...task,plannedTime:null,planStatus:'review',reason:'rain'});continue;}
   if(active.includes('labour')&&task.resource==='labour'){planned.push({...task,plannedTime:null,planStatus:'blocked',reason:'labour'});continue;}
   const start=Math.max(minutes(task.time),active.includes('power')&&task.resource==='pump'?14*60:8*60);
   const keys=[task.date+':'+task.resource];
   if(task.assignee)keys.push(task.date+':person:'+task.assignee.trim().toLowerCase());
   const slots=keys.flatMap(k=>reserved[k]||[]).sort((a,b)=>a.start-b.start);let at=start;
   while(at+task.duration<=18*60){const collision=slots.find(s=>at<s.end&&s.start<at+task.duration);if(!collision)break;at=collision.end;}
   if(at+task.duration>18*60){planned.push({...task,plannedTime:null,planStatus:'blocked',reason:'capacity'});continue;}
   for(const key of keys)(reserved[key]||(reserved[key]=[])).push({start:at,end:at+task.duration});
   planned.push({...task,plannedTime:clock(at),planStatus:'ready',reason:at===minutes(task.time)?'unchanged':active.includes('power')&&task.resource==='pump'?'power':'shared'});
  }
  return planned.sort((a,b)=>(a.plannedTime?minutes(a.plannedTime):2000)-(b.plannedTime?minutes(b.plannedTime):2000));
 }
 function csvCell(value){let s=String(value??'');if(/^[=+@\-\t\r]/.test(s))s="'"+s;return'"'+s.replace(/"/g,'""')+'"';}
 return{number,minutes,clock,totals,marketReturns,conflicts,plan,csvCell};
});
