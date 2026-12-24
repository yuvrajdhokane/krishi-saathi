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
location.hash='#assistant';listeners.hashchange()
const ask=question=>{submit('chat-form',{question});return els['#app'].innerHTML}
assert.match(ask('माझा खर्च किती'),/7,050/)
assert.match(ask('weather'),/ताजा अंदाज नाही/)
assert.match(ask('aajchi kaam sang'),/08:30/)
assert.match(ask('market'),/नमुना भाव/)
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
assert.match(els['#app'].innerHTML,/सर्व्हर · नमुना नोंदी/)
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
