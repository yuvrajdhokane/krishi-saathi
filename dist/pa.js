/* Domain rules for the farm PA. Drafts are read-only until explicitly accepted. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./core.js'));
  else root.FarmPA = factory(root.KrishiCore);
})(typeof window !== 'undefined' ? window : globalThis, function (C) {
  'use strict';
  const valid = ['power', 'rain', 'labour'];
  const flags = list => valid.filter(key => list?.includes(key));
  const timeOrder = (a,b) => C.minutes(a.time)-C.minutes(b.time) || a.priority-b.priority;
  const samePerson = (a,b) => a.assignee && b.assignee &&
    a.assignee.trim().toLowerCase() === b.assignee.trim().toLowerCase();
  const overlap = (a,b) => C.minutes(a.time)<C.minutes(b.time)+b.duration &&
    C.minutes(b.time)<C.minutes(a.time)+a.duration;
  function saved(state, day) {
    if (state.pa?.date===day) return flags(state.pa.conditions);
    return flags(state.tasks.filter(x=>x.date===day && !x.done).map(x=>x.reviewFlag));
  }
  function daily(state, day, selected) {
    const all=state.tasks.filter(a=>a.date===day).slice().sort(timeOrder);
    const open=all.filter(x=>!x.done), done=all.filter(x=>x.done);
    const confirmed=saved(state,day), conditions=flags(selected??confirmed);
    const busy=open.filter(x=>!x.reviewFlag);
    const clashes=[];
    for(let i=0;i<busy.length;i++) for(let j=i+1;j<busy.length;j++){
      const a=busy[i], b=busy[j];
      if ((a.resource===b.resource || samePerson(a,b)) && overlap(a,b)) clashes.push([a,b]);
    }
    // Keep the farmer's preferred start across edits to a previously accepted plan.
    const relaxed=confirmed.some(c=>!conditions.includes(c));
    const inputs=open.map(task=>({...task,time:relaxed ? task.preferredTime||task.time : task.time}));
    const draft=C.plan(inputs,conditions);
    const rows=draft.map(item=>{
      const task=open.find(x=>x.id===item.id);
      const before=task.reviewFlag ? null : task.time;
      const afterFlag=item.plannedTime ? null : item.reason;
      const changed=before!==item.plannedTime || (task.reviewFlag||null)!==afterFlag;
      return {task, before, after:item.plannedTime, flag:afterFlag, reason:item.reason, changed};
    });
    const changes=rows.filter(x=>x.changed);
    const followUps=state.observations.filter(o=>o.date<=day && !o.history?.length)
      .slice().sort((a,b)=>a.date.localeCompare(b.date));
    const totals=C.totals(state.expenses.filter(x=>x.date===day),state.sales.filter(x=>x.date===day));
    return {all,open,done,busy,conditions,confirmed,rows,changes,followUps,totals,clashes,
      pending:!!changes.length || conditions.join()!==confirmed.join()};
  }
  function accept(state,day,conditions) {
    const d=daily(state,day,conditions);
    if(!d.pending) return [];
    for(const {task,after,flag} of d.rows){
      task.preferredTime=task.preferredTime||task.time;
      if(after){ task.time=after; delete task.reviewFlag; }
      else task.reviewFlag=flag;
    }
    state.pa={date:day,conditions:d.conditions};
    return d.changes;
  }
  function command(value) {
    const q=String(value).trim().toLowerCase().replace(/[०-९]/g,d=>'०१२३४५६७८९'.indexOf(d));
    if (/अहवाल|हिशोब दाखव|सारांश|report|summary|ahval|ahwal/.test(q)) return {type:'report'};
    if (/सोपव|यादी तयार|चिठ्ठी|निरोप|message|assign|delegate|hand.?over|sopav|sopv/.test(q)) return {type:'delegate'};
    const amounts=q.match(/\d[\d,]*(?:\.\d+)?/g)||[];
    const ask=/किती|कधी|how much|total|kiti|\?/.test(q);
    const category=[
      ['labour',/मजुर|मजूर|मजुरी|मजूरी|maju?r|majoor|labou?r|wages?/],
      ['seeds',/बियाण|बीज|seed|biyane/],
      ['fertilizer',/खत|khat|fertili[sz]er/],
      ['water',/सिंचन|पाणी|irrigation|water|pani/]
    ].find(([,pattern])=>pattern.test(q))?.[0];
    if(!ask && (amounts.length||/नोंदव|जोड|add|record|nond/.test(q)) &&
       (/खर्च|खरच|expense|kharch|रुपये|रुपय|₹|paid|\brs\b/.test(q)||category)){
      const amount=amounts.length===1 && !/[-−]\s*\d/.test(q) ? C.number(amounts[0]) : 0;
      const crop=[
        ['tomato',/टोमॅटो|टोमाटो|टोमेटो|tomato|tamata/],['cotton',/कपाशी|कापूस|कापस|kapus|kapas|cotton/],
        ['onion',/कांद|onion|kanda/],['wheat',/गहू|गव्ह|wheat|gahu/]
      ].find(([,pattern])=>pattern.test(q))?.[0];
      return {type:'expense',amount:amount>0 && amount<=1e8?amount:null,category:category||'other',crop};
    }
    const conditions=[];
    if(!ask){
      if (/वीज नाही|वीज गेल|वीज बंद|लाईट नाही|लाइट नाही|लाईट गेल|power (cut|out|off)|no (power|electricity)|(light|vij|veej) (geli|nahi|nai|band)/.test(q)) conditions.push('power');
      if (/(मजूर|मजुर|माणसं|मजुूर|majur|majoor|labou?r|worker).{0,20}(नाही|नाहीत|नस|nai|nahi|unavailable|absent)|no (workers?|labou?r)/.test(q)) conditions.push('labour');
      if (/पाऊस (आला|पड|आहे)|पावसाचा अंदाज|पाऊस ये|raining|rain forecast|paus (aala|ala|ahe|pad)/.test(q)) conditions.push('rain');
    }
    if(conditions.length) return {type:'plan',conditions:flags(conditions)};
    if (/काम|task|today|kaam|kay karu|काय करू|काय करु|\bkam\b|पहिल|first|आधी|plan/.test(q) && !/खर्च|expenses?|cost|kharch/.test(q)) return {type:'agenda'};
    return {type:'question'};
  }
  return {daily,saved,accept,command};
});
