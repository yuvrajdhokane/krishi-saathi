const assert=require('node:assert/strict')
global.window=global; global.KrishiCore=require('../android/app/src/main/assets/core.js')
let els={},listeners={},data={},alarms,commands=[]
global.setInterval=global.setTimeout=global.scrollTo=()=>{}
global.addEventListener=(k,f)=>listeners[k]=f
global.location={hash:'#dashboard'}
global.prompt=(k,v)=>{commands.push(k);if(k==='sync')alarms=JSON.parse(v);return 'false'}
global.document={documentElement:{},addEventListener,querySelectorAll:()=>[],querySelector:k=>els[k]??=( {dataset:{},addEventListener(){},setAttribute(){},showModal(){},close(){},focus(){},classList:{add(){},remove(){}}})}
global.localStorage={setItem:(k,v)=>data[k]=v,getItem:k=>data[k]}
global.FormData=class {constructor(f){this.get=k=>f[k]}}
const Clock=Date;global.Date=class extends Clock{constructor(...args){super(...(args.length?args:['2026-12-24T07:00:00']))}static now(){return new Clock('2026-12-24T07:00:00').getTime()}}
require('../android/app/src/main/assets/app.js')
const click=(action,id)=>listeners.click({target:{closest:()=>({dataset:{action,id}})}})
const submit=(id,fields)=>listeners.submit({preventDefault(){},target:{id,dataset:{},...fields}})
assert.match(els['#app'].innerHTML,/id="profile"/)
assert.match(els['#app'].innerHTML,/data-action="land-records"/)
assert.doesNotMatch(els['#app'].innerHTML,/युवराज/)
for(const lang of ['mr','en']){
  assert.doesNotMatch(els['#app'].innerHTML,/name="soil"|मातीचा प्रकार|Soil type/)
  assert.match(els['#app'].innerHTML,/name="water"/)
  click('language')
}
submit('profile',{farmer:'अनिल',village:'पुणे',total:'२',water:'विहीर'})
const farm=()=>JSON.parse(data['krishisaathi-demo-v1'])
assert.deepEqual(farm().profile,{farmer:'अनिल',village:'पुणे',total:2,water:'विहीर'})
click('profile')
assert.doesNotMatch(els['#modal'].innerHTML,/name="soil"/)
assert.match(els['#modal'].innerHTML,/विहीर/)
assert.equal(farm().plots.length,0)
assert.equal(farm().tasks.length,0)
assert.equal(farm().expenses.length,0)
const plot={name:'पूर्व',location:'पुणे',area:'2',crop:'tomato',stage:'1',sown:'2026-10-01'}
submit('plot-form',{...plot,area:'3'})
assert.equal(farm().plots.length,0)
submit('plot-form',plot)
assert.equal(farm().plots.length,1)
for(const view of ['farm','planner','market','expenses','dashboard','assistant']){location.hash='#'+view;listeners.hashchange()}
for(const time of ['08:00','08:30'])submit('daily',{title:'काम',time,plot:farm().plots[0].id,res:'pump',duration:'60'})

const ask=question=>{submit('chat-form',{question});return els['#app'].innerHTML}
assert.match(ask('माझा खर्च किती'),/₹0/)
assert.match(ask('weather'),/ताजा अंदाज नाही/)
assert.match(ask('aajchi kaam sang'),/08:30/)
assert.match(ask('market'),/बाजार/)
assert.match(ask('पिकाला कोणता रोग झाला'),/कृषितज्ज्ञ/)
assert.match(ask('माझी पिकं कोणती'),/टोमॅटो/)
const current=()=>JSON.parse(data['krishisaathi-demo-v1']).tasks[1].time
assert.match(ask('schedule'),/approve-agent/)
assert.equal(current(),'08:30')
click('cancel-agent');assert.equal(current(),'08:30')
ask('वेळापत्रक');click('approve-agent');assert.equal(current(),'09:00')
assert.doesNotMatch(ask('schedule'),/approve-agent/)
submit('pair',{token:'testtoken'})
window.agentResult(10,'tasks')
assert.match(els['#app'].innerHTML,/सर्व्हर जोडला आहे/)
ask('tasks');window.agentResult(11,'tasks')
assert.match(els['#app'].innerHTML,/सर्व्हर · माझ्या नोंदी/)
ask('tasks');window.agentResult(12,'')
assert.match(els['#app'].innerHTML,/सर्व्हर उपलब्ध नाही/)
console.log('Agent pass')

assert.doesNotMatch(els['#app'].innerHTML,/class="demo-pill"/)
assert.match(els['#app'].innerHTML,/id="mitra"/)
click('connect')
window.mitraEvent('greeting','')
assert.match(els['#mitra'].outerHTML,/हो, सांगा/)
window.mitraEvent('question','माझा खर्च किती')
assert.ok(commands.includes('speak'))

assert.match(ask('माझी किती एकर जमीन आहे'),/2 एकर/)

const routes=[]
const previous=global.prompt
global.prompt=(key,value)=>{if(key==='landPortal'){routes.push(value);return 'ok'}return previous(key,value)}
for(const view of ['dashboard','farm']){
 location.hash='#'+view;listeners.hashchange()
 assert.match(els['#app'].innerHTML,/data-action="land-records"/)
 click('land-records')
 assert.match(els['#modal'].innerHTML,/bhulekh.mahabhumi.gov.in/)
 assert.match(els['#modal'].innerHTML,/digitalsatbara.mahabhumi.gov.in/)
 click('close-modal')
}
location.hash='#assistant';listeners.hashchange()
for(const q of ['माझा सातबारा दाखव','८अ उतारा','7/12','8A extract']){
 els['#modal'].innerHTML=''
 ask(q)
 assert.match(els['#modal'].innerHTML,/land-portal/)
}
assert.deepEqual(routes,[])
click('land-portal','view');click('land-portal','signed');click('land-portal','invalid')
assert.deepEqual(routes,['view','signed'])
console.log('Land records passed')

const schemeCommands=[]
global.prompt=(key,value)=>{
 if(key==='schemeStatus')return JSON.stringify({enabled:false,allowed:true,insurance:{rows:['<unsafe>'],time:100},dbt:{rows:[]}})
 if(key.startsWith('scheme')){schemeCommands.push([key,value]);return 'ok'}
 return previous(key,value)
}
location.hash='#dashboard';listeners.hashchange()
assert.match(els['#app'].innerHTML,/data-action="schemes"/)
click('schemes')
assert.match(els['#modal'].innerHTML,/पीक विमा/)
assert.match(els['#modal'].innerHTML,/&lt;unsafe&gt;/)
listeners.input({target:{id:'scheme-search',value:'सिंचन'}})
assert.match(els['#scheme-items'].innerHTML,/ठिबक/)
assert.doesNotMatch(els['#scheme-items'].innerHTML,/PMFBY/)
click('scheme-toggle')
click('scheme-link','pmfby')
click('scheme-link','https://example.invalid')
assert.deepEqual(schemeCommands,[['schemeCheck','cached'],['schemeToggle','yes'],['schemeLink','pmfby']])
location.hash='#assistant';listeners.hashchange()
els['#modal'].innerHTML=''
ask('पीक विमा योजना')
assert.match(els['#modal'].innerHTML,/scheme-status/)
console.log('Scheme page passed')


const voiceCalls=[]
global.prompt=(name,value)=>{
 voiceCalls.push([name,value])
 if(name==='localAvailable')return 'true'
 return previous(name,value)
}
click('close-modal')
click('mitra-menu')
assert.match(els['#modal'].innerHTML,/mitra-system/)
click('mitra-train')
assert.deepEqual(voiceCalls.at(-1),['wake','train'])
window.mitraEvent('sample2')
assert.match(els['#train-line'].textContent,/2\/3/)
click('close-modal')
assert.deepEqual(voiceCalls.at(-1),['wake','off'])
click('mitra-input')
assert.deepEqual(voiceCalls.at(-1),['voiceData','input'])
window.mitraEvent('question','हे मित्र माझी जमीन किती एकर आहे')
const spoken=()=>JSON.parse(voiceCalls.filter(a=>a[0]==='speak').at(-1)[1])
assert.equal(spoken().lang,'mr')
assert.match(spoken().text,/2 एकर/)
click('language')
assert.equal(farm().lang,'en')
window.mitraEvent('request')
assert.deepEqual(voiceCalls.at(-1),['voice','en'])
window.farmVoice('Hey Mitra, what are my tasks today?')
assert.equal(spoken().lang,'en')
assert.match(spoken().text,/Pending tasks/)
click('scan-bill')
assert.deepEqual(voiceCalls.at(-1),['tools','scan'])
click('live-price')
assert.deepEqual(voiceCalls.at(-1),['tools','market'])
console.log('Voice setup, spoken answers and shortcuts passed')
