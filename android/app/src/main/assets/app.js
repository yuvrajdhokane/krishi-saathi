(function(){
 'use strict';
 const C=window.KrishiCore,KEY='krishisaathi-demo-v1'; const localDay=()=>{const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')};let TODAY=localDay();
 const $=(s,root=document)=>root.querySelector(s);
 const h=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 function emptyFarm(){return {version:1,lang:'mr',personal:true,plots:[],tasks:[],expenses:[],sales:[],observations:[],history:[]}}
 let state,blocked=false;
 try{
   const raw=localStorage.getItem(KEY);state=raw?JSON.parse(raw):emptyFarm();
   if(state.version!==1||!['plots','tasks','expenses','sales','observations','history'].every(k=>Array.isArray(state[k])))throw Error();
   if(!state.personal){
     // Edited legacy plots were saved with identical name and nameEn.
     state.plots=state.plots.filter(x=>!/^p[123]$/.test(x.id)||x.name===x.nameEn);
     state.tasks=state.tasks.filter(x=>!x.sample&&!/^t[1-4]$/.test(x.id));
     state.expenses=state.expenses.filter(x=>!/^e[1-5]$/.test(x.id));
     state.observations=state.observations.filter(x=>x.id!=='o1'||x.history?.length);
     state.history=state.history.filter(x=>!/^p[123]$/.test(x.plotId)||state.plots.some(p=>p.id===x.plotId));
     state.personal=true;
   }
 }catch{blocked=true;state=emptyFarm()}
 const used=(except='')=>state.plots.reduce((s,p)=>s+(p.id===except?0:Math.round(p.area*100)),0);
 function areaValue(v){
   const num=v.replace(/[०-९]/g,d=>'०१२३४५६७८९'.indexOf(d));
   return /^\d{1,5}(?:\.\d{1,2})?$/.test(num)&&Number(num)>0&&Number(num)<=10000?Number(num):0;
 }
 function orphaned(){return [...state.tasks,...state.expenses,...state.sales,...state.observations].filter(x=>!state.plots.some(p=>p.id===x.plotId))}
 function profile(){
   const x=state.profile||{};
   return '<form id="profile" class="farm-form">'+field(t('शेतकऱ्याचं नाव','Farmer name'),'farmer',x.farmer||'','text','required maxlength="55"')+
   field(t('गाव / तालुका','Village / town'),'village',x.village||'','text','required maxlength="80"')+
   field(t('एकूण जमीन (एकर)','Total land (acres)'),'total',x.total||'','text','required inputmode="decimal" maxlength="8"')+
   field(t('पाण्याचा स्रोत (ऐच्छिक)','Water source (optional)'),'water',x.water||'','text','maxlength="60"')+
   (state.plots.length?'<p>'+t('नोंदवलेलं क्षेत्र','Existing plots')+' · '+n(used()/100)+' '+t('एकर','acres')+'</p>':'')+
   '<p class="error" id="form-error" role="alert"></p><button class="btn btn-primary" type="submit">'+icon('check',18)+t('माहिती सेव्ह करा','Save details')+'</button></form>';
 }
 const schemes=[
 ['pmfby','पीक विमा • PMFBY','Crop insurance • PMFBY','हंगाम, पिकाचा विमा, अर्ज व नुकसान नोंद','Season, enrolment, policy and loss reporting'],
 ['insurance','महाराष्ट्र पीक विमा परिपत्रके','Maharashtra crop insurance notices','जिल्हानिहाय पीक कॅलेंडर व शासन निर्णय','District crop calendar and state notices'],
 ['kisan','पीएम किसान सन्मान निधी','PM-KISAN','नोंदणी, ई-केवायसी आणि हप्त्याची स्थिती','Registration, eKYC and status'],
 ['namo','नमो शेतकरी महासन्मान निधी','Namo Shetkari Mahasanman Nidhi','महाराष्ट्राची आर्थिक मदत योजना','State income support portal'],
 ['dbt0','ठिबक आणि तुषार सिंचन','Micro irrigation','प्रति थेंब अधिक पीक','Per drop more crop'],
 ['dbt1','कृषी यांत्रिकीकरण','Farm mechanisation','यंत्रे आणि अवजारे','Farm machinery and implements'],
 ['dbt5','वैयक्तिक शेततळे','Farm ponds','मुख्यमंत्री शाश्वत कृषी सिंचन योजना','Water storage for your farm'],
 ['dbt4','फळबाग लागवड','Orchard planting','भाऊसाहेब फुंडकर योजना','Bhausaheb Fundkar scheme'],
 ['dbt2','बिरसा मुंडा कृषी क्रांती योजना','Birsa Munda Krishi Kranti','पात्रता व कागदपत्रे','Eligibility and documents'],
 ['dbt3','डॉ. बाबासाहेब आंबेडकर कृषी स्वावलंबन','Dr. Babasaheb Ambedkar Krishi Swavalamban','पात्रता व कागदपत्रे','Eligibility and documents'],
 ['dbt6','शेतकरी अपघात सुरक्षा','Farmer accident assistance','गोपीनाथ मुंडे सानुग्रह अनुदान','Gopinath Munde assistance scheme'],
 ['dbt7','काजू कलम वाटप','Cashew graft distribution','अर्जाची माहिती','Application details'],
 ['dbt','सर्व महाडीबीटी योजना','All MahaDBT schemes','योजना, शेतकरी लॉगिन आणि अर्ज','Browse, sign in and apply'],
 ['agri','महाराष्ट्र कृषी विभाग','Maharashtra Agriculture Department','अधिकृत माहिती आणि परिपत्रके','Government information and notices']
 ];
 function schemeCard(){
   return '<button type="button" class="land-entry scheme-entry" data-action="schemes"><span>'+icon('bell',23)+'</span><span><strong>'+t('शासकीय योजना आणि सूचना','Schemes & alerts')+'</strong><small>'+t('पीक विमा · पीएम किसान · महाडीबीटी','Crop insurance · PM-KISAN · MahaDBT')+'</small></span>'+icon('chevron',18)+'</button>';
 }
 function schemeButton(k,label,detail){
   return '<button type="button" class="scheme-link" data-action="scheme-link" data-id="'+k+'"><span><b>'+h(label)+'</b><small>'+h(detail)+'</small></span>'+icon('chevron',17)+'</button>';
 }
 function schemeRows(q=''){
   const rows=schemes.filter(row=>row.join(' ').toLowerCase().includes(q.trim().toLowerCase()));
   return rows.map(([key,m,e,dm,de])=>schemeButton(key,t(m,e),t(dm,de))).join('')||t('दुसरा शब्द शोधा.','Try another keyword.');
 }
 function schemeStatus(){
   let data={};
   try{data=JSON.parse(native('schemeStatus',lang))||{}}catch{}
   const enabled=data.enabled,denied=enabled&&!data.allowed;
   const feed=['insurance','dbt'].map(k=>{
     const item=data[k]||{},rows=item.rows||[],src=k==='insurance'?t('पीक विमा','Crop insurance'):t('महाडीबीटी','MahaDBT');
     return '<details class="scheme-list"><summary>'+src+' ('+rows.length+')</summary><small>'+
      (item.time?t('शेवटची तपासणी ','Last checked ')+h(new Date(item.time).toLocaleString()):t('अद्याप तपासलेले नाही','Not checked yet'))+
      (item.error?t(' · अपडेट मिळाले नाही. पोर्टल तपासा.',' · Update unavailable. Check portal.'):'')+'</small>'+
      rows.map(title=>schemeButton(k,title,src+' ↗')).join('')+'</details>';
   }).join('');
   return '<div class="rowkit">'+button('scheme-toggle',enabled?t('सूचना बंद करा','Disable alerts'):t('योजनांच्या सूचना सुरू करा','Enable alerts'),'bell')+button('scheme-refresh',t('आता तपासा','Refresh'),'refresh','secondary')+'</div>'+
    (denied?button('scheme-settings',t('फोनमध्ये सूचना चालू करा','Allow notifications on phone'),'bell','secondary'):'')+
    '<small>'+t('पहिल्या तपासणीनंतर पीक विमा परिपत्रकांत किंवा महाडीबीटीच्या यादीत नवीन नोंद दिसल्यास सूचना मिळेल. इंटरनेटवर साधारण ६ तासांनी तपासणी होते.','After the first check, get alerts for new Maharashtra insurance notices or MahaDBT listings. Checks run about every 6 hours online.')+'</small>'+feed;
 }
 window.schemeUpdated=()=>{const box=$('#scheme-status');if(box)box.innerHTML=schemeStatus()};
 window.openSchemes=()=>{
   modal(t('शासकीय योजना','Government schemes'),t('अर्ज व पात्रता अधिकृत पोर्टलवर तपासा.','Check eligibility and applications on the official portal.'),
    '<section class="scheme-box"><div id="scheme-status">'+schemeStatus()+'</div><label for="scheme-search">'+t('योजना शोधा','Find a scheme')+'</label><input type="search" id="scheme-search" placeholder="'+t('पीक विमा, सिंचन…','Insurance, irrigation…')+'"><div id="scheme-items">'+schemeRows()+'</div><small>'+t('ही यादी अर्ज सध्या सुरू असल्याची हमी देत नाही. अंतिम तारीख अधिकृत पोर्टलवर तपासा.','A listing does not imply applications are open. Confirm deadlines on the official portal.')+'</small></section>');
   native('schemeCheck','cached');
 };
 function recordsCard(){
   return schemeCard()+'<button type="button" class="land-entry" data-action="land-records"><span>'+icon('receipt',23)+'</span><span><strong>'+t('७/१२ आणि ८अ उतारे','7/12 & 8A extracts')+'</strong><small>'+t('महाराष्ट्र शासन · पहा किंवा प्रत मिळवा','Maharashtra · View or get a copy')+'</small></span>'+icon('chevron',18)+'</button>';
 }
 function openRecords(){
   const option=(key,ic,title,hint,host)=>'<button type="button" class="land-option" data-action="land-portal" data-id="'+key+'">'+icon(ic,23)+'<span><strong>'+title+' ↗</strong><small>'+hint+'</small><small>'+host+'</small></span></button>';
   modal(t('७/१२ आणि ८अ उतारे','7/12 & 8A extracts'),t('महाराष्ट्र शासनाची वेबसाइट फोनच्या ब्राउझरमध्ये उघडेल.','Opens a Maharashtra government website in your browser.'),
    '<div class="land-choices">'+
    option('view','map',t('महाभूलेखवर उतारा पहा','View on Mahabhulekh'),t('माहितीसाठी ७/१२ किंवा ८अ निवडा. जिल्हा, तालुका, गाव आणि मागितलेले तपशील भरा.','Select 7/12 or 8A for viewing. Enter district, taluka, village and the requested details.'),'bhulekh.mahabhumi.gov.in')+
    option('signed','download',t('डिजिटल स्वाक्षरीची प्रत मिळवा','Get a digitally signed copy'),t('पोर्टलवर लॉगिन करून उतारा निवडा. डाउनलोडसाठी शुल्क लागू शकते.','Sign in and select the extract. A download fee may apply.'),'digitalsatbara.mahabhumi.gov.in')+
    '<p>'+t('OTP किंवा पासवर्ड फक्त सरकारी पोर्टलवर भरा. कृषीसाथीमध्ये उतारा साठवला जात नाही.','Enter your OTP or password only on the official portal. Krishi Saathi does not store the extract.')+'</p>'+
    '<p id="land-error" role="alert"></p></div>');
 }
 function asksForRecords(q){
   return /(?:[7७]\s*[/\-]\s*(?:12|१२)|सात\s*बारा|saat\s*baaraa?|sat\s*bara|[8८]\s*(?:अ|a\b)|आठ\s*अ|उतार[ाे]|land records?|mahabhulekh|महाभूलेख)/i.test(q);
 }
 function welcome(){
   document.documentElement.lang=lang;
   $('#app').innerHTML='<main class="firstfarm"><header><img width="38" src="./mark.svg" alt=""><strong>'+t('कृषीसाथी','Krishi Saathi')+'</strong><button class="lang-btn" data-action="language">'+t('English','मराठी')+'</button></header><section><h1>'+t('स्वागत आहे!','Welcome!')+'</h1><p>'+t('तुमच्या शेताची माहिती भरा','Set up your farm')+'</p></section>'+(blocked?'<p>'+t('जतन केलेल्या नोंदी उघडल्या नाहीत. बदल केलेले नाहीत.','Saved data unavailable. No changes made.')+'</p>':profile())+recordsCard()+'</main>'
 }
 function summary(){
   const x=state.profile;
   return '<section class="panel kit"><strong>'+h(x.village)+' · '+n(x.total)+' '+t('एकर','acres')+'</strong><span>'+t('प्लॉटला न जोडलेली जमीन','Unallocated area')+' · '+n((Math.round(x.total*100)-used())/100)+' '+t('एकर','acres')+'</span><div class="rowkit">'+button('profile',t('माहिती बदला','Edit profile'),'map','secondary')+button('add-plot',t('प्लॉट जोडा','Add plot'))+'</div></section>';
 }
 let lang=state.lang==='en'?'en':'mr';
 const t=(mr,en)=>lang==='mr'?mr:en;
 const ui={view:'dashboard',menu:false,plot:'',taskFilter:'all',expensePlot:'',scenario:'normal',q:'',freight:'',commission:'',messages:[],billImage:'',healthImage:''};
 const crops={soybean:{mr:"सोयाबीन",en:"Soybean",emoji:"🌱",color:"#769652",days:110},maize:{mr:"मका",en:"Maize",emoji:"🌽",color:"#afb73e",days:110},cane:{mr:"ऊस",en:"Sugarcane",emoji:"🌿",color:"#479569",days:365},tomato:{mr:'टोमॅटो',en:'Tomato',emoji:'🍅',color:'#82a96b',days:110},cotton:{mr:'कापूस',en:'Cotton',emoji:'🌿',color:'#b5bd7b',days:170},onion:{mr:'कांदा',en:'Onion',emoji:'🧅',color:'#b29bb7',days:120},wheat:{mr:'गहू',en:'Wheat',emoji:'🌾',color:'#c5b471',days:120}};
 const navs=[['dashboard','grid','आढावा','Overview'],['farm','map','माझी शेती','My farm'],['planner','calendar','कामांचं नियोजन','Activity planner'],['expenses','wallet','खर्च व बिलं','Expenses & bills'],['market','store','बाजार व विक्री','Markets & sales'],['assistant','chat','मराठी मदतनीस','Farm companion']];
 const icons={grid:'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',map:'<path d="m9 18-6 3V6l6-3 6 3 6-3v15l-6 3-6-3Zm0 0V3m6 3v15"/>',calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 11h18m-13 5h3m3 0h2"/>',leaf:'<path d="M20 3c-9-1-15 3-15 9a7 7 0 0 0 7 7c6 0 9-7 8-16ZM4 21l11-11m-5 5v-5m0 5h5"/>',wallet:'<path d="M20 8V5H5a3 3 0 0 0 0 6h16v9H5a3 3 0 0 1-3-3V8m19 4h-6v5h6m-3-2h.01"/>',store:'<path d="m3 9 2-6h14l2 6M3 9v3a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0V9H3Zm2 6v6h14v-6M10 21v-5h4v5"/>',chat:'<path d="M21 11.5a8.5 8.5 0 0 1-8.5 8.5H8l-5 2 2-5v-5.5A8.5 8.5 0 0 1 13.5 3 8 8 0 0 1 21 11.5Z"/><path d="M8 11h8m-8 4h5"/>',sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',cloud:'<path d="M7 18a5 5 0 1 1 1-9 7 7 0 0 1 13 4 5 5 0 0 1-5 5H7Z"/>',rain:'<path d="M5 15a4 4 0 1 1 1-8 6 6 0 0 1 12-1 4.5 4.5 0 0 1 .5 9M8 17l-1 3m6-3-1 3m6-3-1 3"/>',drop:'<path d="M12 2S4.5 10 4.5 15a7.5 7.5 0 0 0 15 0C19.5 10 12 2 12 2Z"/><path d="M8 15c0 2 1 3 3 3"/>',wind:'<path d="M3 8h12a3 3 0 1 0-3-3M3 12h16a3 3 0 1 1-3 3M3 17h6a2 2 0 1 1-2 2"/>',check:'<path d="m5 12 4 4L19 6"/>',plus:'<path d="M12 5v14M5 12h14"/>',close:'<path d="m6 6 12 12M6 18 18 6"/>',clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',bell:'<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9Zm-9 12a3 3 0 0 0 6 0"/>',globe:'<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/>',spark:'<path d="m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5L12 3Z"/>',pin:'<path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',rupee:'<path d="M6 4h12M6 8h12M7 4h3a5 5 0 0 1 0 10H7l9 7"/>',camera:'<path d="m8 4-2 3H3v14h18V7h-3l-2-3H8Z"/><circle cx="12" cy="13" r="4"/>',receipt:'<path d="m5 3 3 2 4-2 4 2 3-2v18l-3-2-4 2-4-2-3 2V3Zm4 6h6m-6 4h6m-6 4h3"/>',upload:'<path d="M12 16V3m-5 5 5-5 5 5M4 16v5h16v-5"/>',download:'<path d="M12 3v13m-5-5 5 5 5-5M4 17v4h16v-4"/>',info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-10h.01"/>',shield:'<path d="m12 2 9 4v6c0 5-9 10-9 10S3 17 3 12V6l9-4Zm-4 9 3 3 5-5"/>',menu:'<path d="M4 6h16M4 12h16M4 18h16"/>',play:'<path d="m9 5 11 7-11 7V5Z"/>',bolt:'<path d="m13 2-9 12h7l-1 8 10-13h-7l0-7Z"/>',people:'<circle cx="9" cy="7" r="3"/><path d="M3 21v-4a6 6 0 0 1 12 0v4m1-17a3 3 0 0 1 0 6m2 4a5 5 0 0 1 3 4v3"/>',refresh:'<path d="M20 5v6h-6M4 19v-6h6M5 8a8 8 0 0 1 13-3l2 2M4 17l2 2a8 8 0 0 0 13-3"/>',mic:'<rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3m-4 0h8"/>',send:'<path d="m22 2-7 20-4-9-9-4L22 2Zm0 0L11 13"/>',edit:'<path d="m16 3 5 5-12 12-6 1 1-6L16 3Zm-2 2 5 5"/>',flask:'<path d="M9 3h6M10 3v6l-6 10a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2L14 9V3M7 15h10"/>',chevron:'<path d="m9 5 7 7-7 7"/>',history:'<path d="M3 11a9 9 0 1 1 2 7M3 4v7h7m2-4v6l4 2"/>',box:'<path d="m12 2 10 5-10 5L2 7l10-5Zm-10 5v10l10 5 10-5V7M12 12v10M7 5l10 5"/>',crop:'<path d="M12 22V8m0 9c-6 0-9-3-9-8 6 0 9 3 9 8Zm0-4c6 0 9-3 9-8-6 0-9 3-9 8Zm0-5c-4-3-4-5 0-7 4 2 4 4 0 7Z"/>'};
 function icon(name,size=20){return'<svg width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(icons[name]||icons.leaf)+'</svg>';}
 function money(v){return new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:2}).format(v||0);}
 function n(v){return new Intl.NumberFormat('en-IN',{maximumFractionDigits:2}).format(v);}
 function date(v,full=false){try{return new Intl.DateTimeFormat(lang==='mr'?'mr-IN':'en-IN',{day:'numeric',month:full?'long':'short',...(full?{year:'numeric'}:{}),timeZone:'UTC'}).format(new Date(v+'T12:00:00Z'));}catch{return h(v);}}
 function crop(c){const p=crops[c]||crops.tomato;return{...p,name:p[lang]};}
 function plot(id){return state.plots.find(p=>p.id===id)||state.plots[0];}
 function plotName(p){return p?h(lang==='en'&&p.nameEn?p.nameEn:p.name):t('प्लॉट नाही','No plot');}
 function days(p){return Math.max(1,Math.floor((new Date(TODAY+'T12:00:00Z')-new Date(p.sown+'T12:00:00Z'))/86400000)+1);}
 function uid(prefix){return prefix+Date.now().toString(36)+Math.random().toString(36).slice(2,7);}
 function category(c){return({fertilizer:t('खत','Fertilizer'),seeds:t('बियाणे','Seeds'),labour:t('मजुरी','Labour'),water:t('सिंचन','Irrigation'),selling:t('विक्री खर्च','Selling costs'),other:t('इतर','Other')})[c]||t('इतर','Other');}
 function stageName(i){return[t('पेरणी','Sowing'),t('वाढ','Growth'),t('फुलोरा / पुढील वाढ','Flowering / maturity'),t('कापणी','Harvest')][i]||t('वाढ','Growth');}
 function taskTitle(task){if(task.title)return task.title;const p=plot(task.plotId),c=p?crop(p.crop).name:'';return({irrigation:t(c+'ला पाणी देणे','Irrigate '+c.toLowerCase()),weeding:t('प्लॉटमधील तण काढणे','Remove weeds'),inspection:t('पिकाचं निरीक्षण नोंदवणे','Record crop observation')})[task.kind]||t('शेतीचं काम','Farm activity');}
 function resource(r){return({pump:t('पंप','Pump'),labour:t('मजूर','Labour'),owner:t('स्वतः','Farmer')})[r]||r;}
 function toast(message){const el=$('#toast');clearTimeout(toast.timer);el.textContent=message;el.classList.add('visible');toast.timer=setTimeout(()=>el.classList.remove('visible'),4100);}
 function persist(){if(!state.profile||blocked)return false;state.lang=lang;try{localStorage.setItem(KEY,JSON.stringify(state));sync();return true;}catch{return false;}}
 function change(fn,message){fn();const saved=persist();render();toast(saved?message:t('नोंद या सत्रापुरती ठेवली आहे; ब्राउझरमध्ये साठवता आली नाही.','Saved for this session only; browser storage is unavailable.'));}
 function log(mr,en,plotId=''){state.history.unshift({id:uid('h'),mr,en,plotId,time:new Date().toISOString()});state.history=state.history.slice(0,40);}
 function navigate(view){ui.menu=false;if(location.hash==='#'+view)render();else location.hash=view;window.scrollTo({top:0,behavior:'instant'});}
 function navLabel(view){const a=navs.find(n=>n[0]===view);return a?t(a[2],a[3]):'';}
 function plotOptions(selected=''){return state.plots.map(p=>'<option value="'+h(p.id)+'" '+(p.id===selected?'selected':'')+'>'+plotName(p)+' · '+h(crop(p.crop).name)+'</option>').join('');}
 function stat(label,value,foot,ico,tone='',suffix=''){return'<div class="stat-card"><div class="stat-top"><span class="stat-label">'+label+'</span><span class="stat-icon '+tone+'">'+icon(ico,18)+'</span></div><div class="stat-value">'+value+(suffix?'<small>'+suffix+'</small>':'')+'</div><div class="stat-foot">'+foot+'</div></div>';}
 function pageHeading(eyebrow,title,desc,actions=''){return'<div class="page-heading"><div><div class="eyebrow">'+eyebrow+'</div><h1>'+title+'</h1><p class="subtext">'+desc+'</p></div><div class="heading-actions">'+actions+'</div></div>';}
 function button(action,label,ico='plus',style='primary',extra=''){return'<button class="btn btn-'+style+'" data-action="'+action+'" '+extra+'>'+icon(ico,18)+label+'</button>';}
 function taskRow(task){const p=plot(task.plotId);return'<div class="task-row '+(task.done?'complete':'')+'"><button class="task-check '+(task.done?'checked':'')+'" data-action="toggle-task" data-id="'+h(task.id)+'" aria-label="'+h(taskTitle(task))+'" aria-pressed="'+task.done+'">'+(task.done?icon('check',16):'')+'</button><div class="task-info"><div class="task-title">'+(task.daily?'<button data-action="editdaily" data-id="'+h(task.id)+'">'+h(taskTitle(task))+icon('edit',14)+'</button>':h(taskTitle(task)))+'</div><div class="task-detail">'+plotName(p)+' · '+resource(task.resource)+'</div></div><div class="task-right"><span class="task-time">'+h(task.time)+'</span><span class="tag '+(task.done?'green':task.reviewFlag?'amber':task.kind==='irrigation'?'blue':'gray')+'">'+(task.done?t('पूर्ण','Done'):task.reviewFlag?t('तपासा','Review'):task.kind==='irrigation'?t('सिंचन','Irrigation'):t('आजचं काम','Today'))+'</span></div></div>';}
 function cropMini(p){const c=crop(p.crop);return'<div class="crop-mini"><div class="crop-emoji '+h(p.crop)+'">'+c.emoji+'</div><div class="crop-mini-main"><div class="crop-mini-top"><span>'+h(c.name)+'</span><span class="tag green">'+n(days(p))+t(' वा दिवस',' days')+'</span></div><div class="crop-mini-sub">'+plotName(p)+' · '+n(p.area)+' '+t('एकर','acres')+'</div><div class="progress"><span style="width:'+Math.min(100,days(p)/c.days*100)+'%"></span></div></div></div>';}
 function weatherArt(){return'<svg width="91" height="77" viewBox="0 0 110 90" fill="none" aria-hidden="true"><circle cx="46" cy="33" r="21" fill="#eaca69"/><path d="M46 3v-3m0 63v5M16 33h-6m72 0h-6M24 11l-4-4m48 48 4 4M24 55l-4 4m48-48 4-4" stroke="#d8bc62" stroke-width="3" stroke-linecap="round"/><path d="M38 72a16 16 0 0 1-2-32 23 23 0 0 1 43-4 18 18 0 1 1 7 36H38Z" fill="#f9fbf4" stroke="#e4eacb" stroke-width="1.5"/></svg>';}
 const native=(cmd,data='')=>window.prompt(cmd,data);
 function sync(){if(!state.profile)return;
   native('sync',JSON.stringify(state.tasks.filter(x=>x.daily || (!x.sample && x.date===TODAY)).map(x=>({
     id:x.id,time:x.time,minute:C.minutes(x.time),title:taskTitle(x)+' · '+(plot(x.plotId)?.name||''),done:x.done?x.date:'',daily:!!x.daily,date:x.date
   }))));
 }
 function roll(){if(!state.profile)return;
   const day=localDay();
   if(day!==TODAY || state.tasks.some(x=>x.daily&&x.date!==day)){
     TODAY=day;
     for(const x of state.tasks) if(x.daily&&x.date!==day){ x.done=false;x.date=day;delete x.reviewFlag; }
     persist();render();
   }
 }
 function reminderLabel(){return native('status')==='true'?t('🔔 सूचना चालू · बंद करा','🔔 Reminders on · Disable'):t('🔔 सूचना सुरू करा','🔔 Enable reminders')}
 function tools(){
   return '<section class="panel kit"><div class="rowkit">'+button('newdaily',t('रोजचं काम','Daily task'))+
   '<button class="btn btn-secondary" data-action="enable">'+reminderLabel()+'</button></div>'+
   '<div class="rowkit"><button class="btn btn-secondary" data-action="tools">'+t('जुन्या नोंदी · OCR · लाइव्ह बाजार','Previous records · OCR · Live market')+'</button>'+
   (state.personal?'<b>'+t('माझ्या नोंदी','My records')+'</b>':button('personal',t('नमुना बाजूला ठेवून माझं शेत सुरू करा','Start my own farm'),'crop','secondary'))+'</div>'+
   state.tasks.filter(x=>x.daily).map(x=>'<div class="rowkit"><span>'+h(x.time)+' · '+h(x.title)+'</span><button class="text-btn" data-action="editdaily" data-id="'+x.id+'">'+t('बदला','Edit')+'</button></div>').join('')+'</section>';
 }
 function daily(x){if(!state.plots.length)return showPlot();
   modal(t('रोजचं काम','Daily task'),t('वेळ फोनच्या घड्याळानुसार. सूचना सुरू करा.','Uses phone time. Enable reminders.'),
    '<form id="daily" data-id="'+(x?.id||'')+'">'+field(t('काम','Task'),'title',x?.title||'','text','required maxlength="100"')+
    '<button class="btn btn-secondary" type="button" data-action="dictate">🎙 '+t('बोलून लिहा','Dictate')+'</button>'+
    field(t('वेळ','Time'),'time',x?.time||'','time','required')+
    '<div class="form-field"><label>'+t('प्लॉट','Plot')+'</label><select name="plot">'+plotOptions(x?.plotId||ui.plot)+'</select></div>'+
    '<div class="form-field"><label>'+t('साधन','Resource')+'</label><select name="res">'+['owner','pump','labour'].map(r=>'<option value="'+r+'" '+(x?.resource===r?'selected':'')+'>'+resource(r)+'</option>').join('')+'</select></div>'+
    field(t('मिनिटे','Minutes'),'duration',x?.duration||'','number','min="1" max="720" required')+
    (x?'<label><input type="checkbox" name="remove"> '+t('हे काम काढा','Delete this task')+'</label>':'')+actions(t('सेव्ह करा','Save'))+'</form>');
 }
 let reportFetched=0;let place=JSON.parse(localStorage.getItem('place')||'null'),report=null,loading=false,failed=false,choices=[];
 function forecast(){
   if(!place)return loading?t('शोधत आहे…','Searching…'):t('अंदाजासाठी ठिकाण निवडा.','Choose a place for your forecast.');
   if(!report)return loading?t('हवामान शोधत आहे…','Fetching weather…'):t('माहिती मिळाली नाही. पुन्हा प्रयत्न करा.','Unavailable. Please retry.');
   const c=report.current;
   return c.temperature_2m+' °C · '+t('पाऊस ','Rain ')+report.daily.precipitation_probability_max[0]+'% · '+t('आर्द्रता ','Humidity ')+c.relative_humidity_2m+'% · '+t('वारा ','Wind ')+c.wind_speed_10m+' km/h';
 }
 function weatherPanel(){
   return '<section class="panel kit" id="live"><b>'+icon('cloud',21)+' '+t('आजचं हवामान','Today’s weather')+(place?' · '+h(place.label):'')+'</b><p>'+h(forecast())+'</p>'+(report?'<small>Open-Meteo · '+h(report.current.time.replace('T',' '))+'</small>':'')+
    '<details '+(place&&!choices.length&&!failed?'':'open')+'><summary>'+(place?t('ठिकाण बदला किंवा अपडेट करा','Location & refresh'):t('ठिकाण शोधा','Find location'))+'</summary><div class="rowkit"><input id="town" maxlength="80" value="'+h(!place?state.profile.village:'')+'" placeholder="'+t('गाव किंवा शहर','Village or city')+'"><button class="btn btn-primary" data-action="findtown">'+t('शोधा','Find')+'</button>'+
    (place?'<button class="btn btn-secondary" data-action="refreshweather">↻</button>':'')+'</div>'+
    (failed?t('इंटरनेट तपासा किंवा जवळच्या शहराचं नाव इंग्रजीत लिहून पाहा.','Check your connection or try a nearby city.'):'')+
    choices.map((p,i)=>'<button class="btn btn-secondary" data-action="town" data-id="'+i+'">'+h(p.label)+'</button>').join('')+'</details></section>';
 }
 function paintWeather(){const el=$('#live');if(state.profile&&el)el.outerHTML=weatherPanel()}
 async function weather(query=''){
   if(loading||(!query&&!place)||!state.profile)return;
   failed=false;loading=true;choices=[];
   if(!query){report=null;reportFetched=0;}
   paintWeather();
   const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),15000);
   try{
     const url=query?'https://geocoding-api.open-meteo.com/v1/search?countryCode=IN&count=6&language='+lang+'&name='+encodeURIComponent(query):
       'https://api.open-meteo.com/v1/forecast?latitude='+place.lat+'&longitude='+place.lon+'&current=temperature_2m,relative_humidity_2m,wind_speed_10m&daily=precipitation_probability_max&timezone=auto&forecast_days=1';
     const j=await (await fetch(url,{signal:controller.signal})).json();
     if(query){
       choices=(j.results||[]).filter(p=>p.country_code==='IN').map(p=>({lat:p.latitude,lon:p.longitude,label:[p.name,p.admin2,p.admin1].filter(Boolean).join(', ')}));
       failed=!choices.length;
     }else if(j.current?.time?.slice(0,10)===TODAY && [j.current.temperature_2m,j.current.wind_speed_10m,j.current.relative_humidity_2m,j.daily?.precipitation_probability_max?.[0]].every(Number.isFinite)){report=j;reportFetched=Date.now();}
     else failed=true;
   }catch{failed=true}finally{clearTimeout(timeout);loading=false;paintWeather()}
 }
 window.farmStatus=()=>document.querySelectorAll('[data-action="enable"]').forEach(b=>b.textContent=reminderLabel());
 window.farmResume=()=>{
   if(training && native('wakeMode')!=='training' && native('wakeMode')!=='pending'){
     training=false;closeModal();toast(t('आवाज नोंदवणं थांबलं. पुन्हा प्रयत्न करा.','Voice setup paused. Please start again.'));
   }
   roll();window.farmStatus();if(state.profile&&place&&!$('#modal').open&&!currentWeather())weather()};
 window.farmBack=()=>{if($('#modal').open)closeModal();else if(ui.menu){ui.menu=false;render()}else if(ui.view!=='dashboard')navigate('dashboard');else return false;return true};
 let voiceReply=false,mitraState=native('wakeStatus')==='true'?'standby':'off';
 let training=false;
 native('language',lang);
 function mitraCorner(){
   const on=['standby','listening','awake','greeting','speaking','question','trained','request'].includes(mitraState);
   const label=({awake:t('ऐकतोय…','Listening…'),greeting:t('हो, सांगा','Go ahead'),speaking:t('उत्तर…','Speaking…'),question:t('तपासतोय…','Checking…'),listening:t('मित्रा','Mitra')})[mitraState]||t('मित्रा','Mitra');
   return '<div id="mitra" class="'+(on?'armed ':'')+(['awake','greeting','speaking','question','request'].includes(mitraState)?'live':'')+'"><button data-action="mitra-menu" aria-label="'+t('मित्रा आवाज सेटिंग','Mitra voice controls')+'"><span aria-live="polite">'+label+'</span><b>'+icon('spark',20)+'AI</b></button></div>';
 }
 const voiceLabel=()=>lang==='mr'?'मराठी':'English';
 function openMitra(){
   const mode=native('wakeMode'),on=native('wakeStatus')==='true',local=native('localAvailable')==='true';
   const item=(action,ic,title,desc)=>'<button class="voice-choice" data-action="'+action+'">'+icon(ic,21)+'<span><b>'+title+'</b><small>'+desc+'</small></span>'+icon('chevron',15)+'</button>';
   modal(t('मित्रा • आवाज सेटिंग','Mitra • Voice'),voiceLabel()+' · '+(on?t('ऐकणं सुरू','Wake word on'):t('ऐकणं बंद','Wake word off')),
    '<div class="mitra-menu"><div class="voice-actions">'+button('mitra-now',t('बोलून विचारा','Ask aloud'),'mic')+button('mitra-chat',t('लिहून विचारा','Type'),'chat','secondary')+'</div>'+
    '<p>'+t('ॲप उघडं असताना “हे मित्र” म्हणा. “हो, सांगा” नंतर प्रश्न विचारा.','Say “Hey Mitra” while the app is open. Ask after the greeting.')+'</p>'+
    (on?button('mitra-off',t('ऐकणं बंद करा','Turn off wake word'),'mic','secondary'):'')+
    (mode==='saved'?item('mitra-personal','mic',t('माझा आवाज वापरा','Use my phrase'),t('फोनवर जतन केलेला नमुना','Saved on this phone')):'')+
    (local&&mode!=='system'?item('mitra-system','spark',t('“हे मित्र” सुरू करा','Enable “Hey Mitra”'),t('फोनची ऑफलाइन आवाज ओळख वापरा','Use the phone’s offline recognition')):'')+
    item('mitra-train','mic',t('माझ्या आवाजात “हे मित्र” शिकवा','Teach Mitra my voice'),t('शांत ठिकाणी तीन वेळा बोला. जागं करण्यासाठी भाषा पॅक लागत नाही.','Say it three times in a quiet room. Wake-up works without a language pack.'))+
    '<p class="privacy">'+t('परवानगी दिल्यावर माइक फक्त ॲप समोर असताना ऐकेल. आवाजाच्या नमुन्याची वैशिष्ट्ये फोनवरच राहतात. त्यानंतरचा प्रश्न फोनची आवाज सेवा इंटरनेटवर प्रक्रिया करू शकते.','With permission, wake detection runs locally only while this app is visible. Voice features stay on this device. Your phone’s speech service may process the subsequent question online.')+'</p>'+
    '<details><summary>'+t('आवाजाची मदत आणि डाउनलोड','Speech help & downloads')+'</summary>'+
    item('mitra-input','download',t('आवाज ओळख पॅक','Speech recognition pack'),t('निवडलेल्या भाषेचा पॅक मागवा','Request the selected language from Android'))+
    item('mitra-output','download',t('उत्तर ऐकण्यासाठी आवाज','Spoken reply voices'),t('फोनवरील Text-to-speech सेटिंग','Open voice data or TTS settings'))+
    item('mitra-settings','info',t('माइक परवानगी','Microphone permission'),t('ॲपची सेटिंग उघडा','App settings'))+
    item('mitra-forget','close',t('आवाजाचा नमुना काढा','Forget my phrase'),t('ऐकणं बंद होईल','Also turns off wake-up'))+'</details></div>');
 }
 function startTraining(){
   modal(t('“हे मित्र” शिकवा','Teach “Hey Mitra”'),t('प्रत्येक वेळी सूचना दिसल्यावरच बोला.','Wait for each prompt before speaking.'),
    '<div class="train"><div>'+icon('mic',38)+'</div><strong role="status" id="train-line">'+t('माइक सुरू होतोय…','Starting microphone…')+'</strong><p>'+t('प्रत्येक वेळी एकाच आवाजात “हे मित्र” म्हणा आणि थांबा.','Say “Hey Mitra” the same way each time, then pause.')+'</p>'+button('close-modal',t('रद्द करा','Cancel'),'close','secondary')+'</div>');
   training=true;native('wake','train');
 }
 function mitraAsk(words){
   if(!state.profile||waiting||$('#modal').open){native('releaseMic');return}
   ui.menu=false;ui.view='assistant';
   if(location.hash!=='#assistant')location.hash='assistant';
   voiceReply=true;sendQuestion(words);
 }
 window.mitraEvent=(status,words)=>{
    if(status==='request'){
      if(!state.profile||waiting||$('#modal').open)native('releaseMic');else{navigate('assistant');ui.view='assistant';native('voice',lang)}
      return;
    }
    const msg={
     denied:t('सेटिंगमध्ये माइकची परवानगी द्या.','Allow microphone access in settings.'),
     silent:t('फोनवर या भाषेचा आवाज उपलब्ध नाही. उत्तर स्क्रीनवर वाचा.','No voice for this language. Read the answer on screen.'),
     noService:t('फोनवर आवाज सेवा सापडली नाही. प्रश्न टाइप करा.','No speech service. Type your question.'),
     noSpeech:t('प्रश्न ऐकू आला नाही. पुन्हा बोला.','No question heard. Please try again.'),
     forgotten:t('नमुना काढला.','Voice pattern removed.'),
     trained:t('आवाज जतन झाला. आता “हे मित्र” म्हणा.','Voice saved. Say “Hey Mitra”.'),
     timeout:t('वेळ संपली. शांत ठिकाणी पुन्हा प्रयत्न करा.','Timed out. Try again in a quiet room.'),
     micError:t('माइक उपलब्ध नाही. परवानगी तपासा.','Microphone unavailable. Check permission.'),
     unsupported:t('स्थानिक भाषा उपलब्ध नाही. “हे मित्र” स्वतःच्या आवाजात शिकवा.','Offline recognition unavailable. Teach Mitra your own phrase.')
    }[status];
    if(training&&(/^sample[123]$/.test(status)||status==='again')){
       const line=$('#train-line');
       if(line)line.textContent=status==='again'?t('पुन्हा एकदा बोला','Try once more'):status.slice(-1)+'/3 · '+t('“हे मित्र” म्हणा','Say “Hey Mitra”');
       return;
    }
    if(training&&['trained','timeout','micError','denied'].includes(status)){training=false;closeModal()}
    if(msg)toast(msg);
    if(['silent','noSpeech','noService'].includes(status))return;
    mitraState=status;
    const btn=$('#mitra');if(btn)btn.outerHTML=mitraCorner();
    if(status==='question')mitraAsk(words);
 };
 window.farmVoice=words=>{const input=$('#modal').open&&$('#daily #f-title');if(input)input.value=words.slice(0,100);else if(ui.view==='assistant')mitraAsk(words)};
 function dashboard(){const all=state.tasks.filter(x=>x.date===TODAY).sort((a,b)=>Number(a.done)-Number(b.done)||a.time.localeCompare(b.time)),done=all.filter(x=>x.done).length,tot=C.totals(state.expenses,state.sales);const next=all.filter(x=>!x.done).sort((x,y)=>x.time.localeCompare(y.time))[0];
 const hour=new Date().getHours();
 const greeting=hour<12?t('सुप्रभात','Good morning'):hour<17?t('नमस्कार','Good afternoon'):t('शुभ संध्याकाळ','Good evening');
 const links=[['newdaily','plus','नवं काम','New task'],['add-plot','map','प्लॉट जोडा','Add plot'],['go-market','store','बाजार','Markets'],['add-expense','wallet','खर्च जोडा','Add cost']];
 return `<section class="sunrise">
   <div class="dawn"><div class="dayline">${icon('calendar',15)} ${date(TODAY,true)}</div>
   <h1>${greeting},<br>${h(state.profile.farmer)+'!'}</h1>
   <button data-action="profile">${icon('pin',15)} ${h(state.profile.village)} · ${n(state.profile.total)} ${t('एकर','acres')}</button></div>
   <button class="brief" data-action="go-planner">
     <span class="harvest" style="--pct:${all.length?100*done/all.length:0}%"><b>${n(done)}/${n(all.length)}</b></span>
     <span class="agenda"><small>${next?t('पुढचं काम','Next task')+' · '+h(next.time):t('आजची कामं','Today’s tasks')}</small>
     <strong>${next?h(taskTitle(next)):all.length?t('सगळी कामं पूर्ण!','All done!'):t('आजचं नियोजन करा','Plan your day')}</strong></span>${icon('chevron',19)}
   </button>
 </section>
 <div class="launch">${links.map(([action,ic,mr,en])=>`<button data-action="${action}"><span>${icon(ic,23)}</span>${t(mr,en)}</button>`).join('')}</div>
 <div class="askfarm">
   <button class="talk-now" data-action="mitra-now" aria-label="${t('बोलून विचारा','Speak to Mitra')}">${icon('mic',24)}</button>
   <button class="ask-detail" data-action="go-assistant"><span><b>${t('मित्राला विचारा','Ask Mitra')}</b><small>${t('“आजची कामं कोणती?”','“What’s on my list today?”')}</small></span>${icon('chevron',18)}</button>
 </div>
 ${weatherPanel()}
 <div class="overview"><h2>${t('शेतकरी सेवा','Farmer services')}</h2><button data-action="guide">${t('मार्गदर्शक','Quick tour')} →</button></div>
 <div class="services">${recordsCard()}</div>
 <div class="fast-tools"><button data-action="scan-bill">${icon('receipt',19)}${t('बिल स्कॅन करा','Scan receipt')}</button><button data-action="live-price">${icon('store',19)}${t('बाजारभाव','Live prices')}</button></div>
 <div class="overview"><h2>${t('माझं शेत','My farm')}</h2><button data-action="go-farm">${t('प्लॉट पाहा','View plots')} →</button></div>`+
 '<div class="stats">'+stat(t('एकूण शेतक्षेत्र','Total farm area'),n(state.profile.total),n(state.plots.length)+' '+t('प्लॉट्सची नोंद','plots in your farm'),'map','',' '+t('एकर','acres'))+stat(t('सक्रिय पिकं','Active crop cycles'),n(state.plots.length),t('प्रत्येक प्लॉटचा स्वतंत्र हिशोब','A separate story for every plot'),'crop','gold')+stat(t('आजची पूर्ण कामं','Today’s activities'),done+'<span style="font-size:1rem;color:#b0baab"> / '+all.length+'</span>',n(all.length-done)+' '+t('कामं अजून बाकी','activities still to go'),'check','blue')+stat(t('नोंदवलेला खर्च','Recorded expenses'),money(tot.spent),t('सर्व प्लॉट्स मिळून','Across all plots'),'wallet','purple')+'</div>'+
 '<div class="home-list"><section class="panel"><div class="panel-header"><h2>'+t('आजची कामं','Today’s tasks')+'</h2>'+button('newdaily',t('काम जोडा','Add task'),'plus','secondary')+'</div>'+
 (all.length?all.map(taskRow).join(''):'<p class="empty-hint">'+t('काम आणि वेळ नोंदवून तुमचा दिवस ठरवा.','Add a task and time to plan your day.')+'</p>')+
 '<div class="task-footer"><button class="text-btn" data-action="enable">'+reminderLabel()+'</button></div></section>'+
 '<section class="panel"><div class="panel-header"><h2>'+t('माझी पिकं','My crops')+'</h2>'+button('add-plot',t('प्लॉट जोडा','Add plot'),'plus','secondary')+'</div>'+
 (state.plots.length?state.plots.map(cropMini).join(''):'<p class="empty-hint">'+t('पीक नोंदवण्यासाठी तुमचा पहिला प्लॉट जोडा.','Add your first plot to start a crop record.')+'</p>')+'</section></div>'+
 '<button class="previous" data-action="tools">'+icon('history',16)+t('जुन्या नोंदी आणि साधनं','Previous records & tools')+'</button>';}
 function farmMap(){const rows=Math.ceil(state.plots.length/3),height=Math.max(250,rows*130+80);return'<svg class="farm-map" viewBox="0 0 660 '+height+'" role="img" aria-label="'+t('शेताचा नमुना आराखडा','Schematic farm layout')+'"><defs><pattern id="fieldrows" width="15" height="15" patternUnits="userSpaceOnUse" patternTransform="rotate(-25)"><path d="M0 0v15" stroke="#ffffff" stroke-opacity=".18" stroke-width="4"/></pattern></defs><path d="M20 30H640V'+(height-20)+'H20Z" fill="#e3eaca"/><path d="M0 '+(height-35)+'H660" stroke="#d1c8a8" stroke-width="17"/><path d="M218 20v'+(height-60)+'M431 20v'+(height-60)+'" stroke="#edf0dd" stroke-width="13"/>'+state.plots.map((p,i)=>{const x=32+(i%3)*211,y=38+Math.floor(i/3)*130,c=crop(p.crop);return'<g data-action="select-plot" data-id="'+h(p.id)+'" data-plot="true" tabindex="0" role="button" aria-label="'+plotName(p)+'"><rect x="'+x+'" y="'+y+'" width="184" height="109" rx="10" fill="'+c.color+'" '+(ui.plot===p.id?'stroke="#3d713b" stroke-width="3"':'')+'/><rect x="'+x+'" y="'+y+'" width="184" height="109" rx="10" fill="url(#fieldrows)"/><rect x="'+(x+14)+'" y="'+(y+24)+'" width="155" height="57" rx="7" fill="#ffffffed"/><text x="'+(x+91)+'" y="'+(y+48)+'" fill="#4a6940" text-anchor="middle" font-size="14" font-weight="600">'+h(c.name)+'</text><text x="'+(x+91)+'" y="'+(y+68)+'" fill="#8a9a79" text-anchor="middle" font-size="12">'+n(p.area)+' '+t('एकर','acres')+'</text></g>';}).join('')+'<text x="330" y="'+(height-29)+'" fill="#928970" text-anchor="middle" font-size="12">'+t('प्रवेश रस्ता · नमुना आराखडा','ACCESS ROAD · SCHEMATIC LAYOUT')+'</text></svg>';}
 function farm(){if(!state.plots.length)return summary()+recordsCard();const p=plot(ui.plot),total=C.totals(state.expenses,state.sales,p?.id);return summary()+recordsCard()+pageHeading(t('प्रत्येक प्लॉटची स्वतंत्र नोंद','A PLACE FOR EVERY PLOT'),t('माझी शेती','My farm'),t('तुमचे प्लॉट्स, पिकं आणि वाढीचे टप्पे एकत्र.','Know your plots, your crops and where the season stands.'),button('add-plot',t('प्लॉट जोडा','Add plot')))+'<div class="section-grid">'+state.plots.map(x=>{const c=crop(x.crop);return'<section class="panel plot-card '+(ui.plot===x.id?'selected':'')+'"><div class="plot-card-top"><div class="crop-emoji '+h(x.crop)+'">'+c.emoji+'</div><span class="tag green">'+t('सक्रिय पीक','Active cycle')+'</span></div><h3>'+h(c.name)+'</h3><p class="subtext">'+plotName(x)+'</p><div class="crop-meta"><span>'+icon('map',14)+' '+n(x.area)+' '+t('एकर','acres')+'</span><span>'+icon('calendar',14)+' '+n(days(x))+' '+t('दिवस','days')+'</span></div><div class="crop-stage"><span>'+stageName(x.stage)+'</span><span>'+Math.min(100,Math.round(days(x)/c.days*100))+'%</span></div><div class="progress"><span style="width:'+Math.min(100,days(x)/c.days*100)+'%;background:'+c.color+'"></span></div><div class="card-bottom" style="margin-top:18px"><span class="caption" style="margin:0">'+t('पेरणी: ','Sown: ')+date(x.sown)+'</span><button class="text-btn" data-action="select-plot" data-id="'+h(x.id)+'">'+t('प्लॉट पाहा','View plot')+'</button></div></section>';}).join('')+'</div><div class="field-detail"><section class="panel"><div class="panel-header"><div><h2>'+t('शेताचा आराखडा','Farm layout')+'</h2><p class="subtext">'+t('प्लॉट निवडण्यासाठी त्यावर क्लिक करा.','Select a plot to see its details.')+'</p></div><span class="tag gray">'+t('नमुना','Schematic')+'</span></div>'+farmMap()+'<div class="task-footer">'+icon('info',14)+t('हा दृश्य आराखडा आहे; GPS सीमा मोजलेल्या नाहीत.','A visual layout, not measured GPS boundaries.')+'</div></section><section class="panel panel-pad"><div style="display:flex;justify-content:space-between;align-items:center;gap:10px"><h2>'+plotName(p)+'</h2><button class="text-btn" data-action="edit-plot" data-id="'+h(p.id)+'">'+icon('edit',15)+t('बदला','Edit')+'</button></div><dl class="info-list" style="margin-top:21px"><div><dt>'+t('पीक','Crop')+'</dt><dd>'+crop(p.crop).emoji+' '+h(crop(p.crop).name)+'</dd></div><div><dt>'+t('क्षेत्रफळ','Area')+'</dt><dd>'+n(p.area)+' '+t('एकर','acres')+'</dd></div><div><dt>'+t('पेरणीची तारीख','Sowing date')+'</dt><dd>'+date(p.sown,true)+'</dd></div><div><dt>'+t('नोंदवलेला खर्च','Recorded expenses')+'</dt><dd>'+money(total.spent)+'</dd></div></dl><div class="stage-stepper">'+[0,1,2,3].map(i=>'<div class="stage-step '+(i<=p.stage?'current':'')+'">'+stageName(i)+'</div>').join('')+'</div><p class="caption">'+t('टप्पा तुम्ही संपादित करू शकता. प्रगतीची पट्टी ही कालावधीची नमुना दृश्य मांडणी आहे.','Edit the stage as needed. The progress bar is an illustrative calendar estimate.')+'</p><div class="budget-meter"><h3>'+t('प्लॉटचा इतिहास','Plot history')+'</h3>'+state.history.filter(x=>x.plotId===p.id).slice(0,3).map(x=>'<div class="history-row">'+icon('history',15)+'<span>'+h(x[lang])+'</span></div>').join('')+(!state.history.some(x=>x.plotId===p.id)?'<p style="margin-top:8px">'+t('या प्लॉटवर केलेली नवीन कामं आणि खर्च इथे दिसतील.','New activities and expenses for this plot will appear here.')+'</p>':'')+'</div></section></div>';}
 function reason(code){return({unchanged:t('उपलब्ध वेळेत हे काम शक्य आहे.','This activity fits the available window.'),shared:t('एकच साधन दोन कामांना लागू नये म्हणून वेळ बदलली.','Moved to avoid two activities using the same resource.'),power:t('सकाळी वीज नाही. पंप दुपारी २ नंतर उपलब्ध आहे.','Morning power outage. The pump is available after 14:00.'),rain:t('पावसाच्या नमुना अंदाजामुळे सिंचन पुन्हा तपासा.','The sample rain forecast means irrigation needs review.'),labour:t('आज मजूर उपलब्ध नाही. पर्याय ठरवा.','No labour is available today. An alternative is needed.'),capacity:t('संध्याकाळी ६ पर्यंत उपलब्ध वेळ पुरत नाही.','Not enough capacity before the 18:00 cutoff.')})[code]||'';}
 function currentPlan(){return C.plan(state.tasks.filter(x=>x.date===TODAY),ui.scenario);}
 function planner(){const tasks=state.tasks.filter(x=>x.date===TODAY),plan=currentPlan(),changed=plan.filter(x=>x.plannedTime&&x.plannedTime!==x.time).length;return pageHeading(t('परिस्थिती बदला. परिणाम पाहा.','CHANGE THE CONDITIONS. SEE THE DIFFERENCE.'),t('कामांचं नियोजन','Activity planner'),t('एक पंप, ठरावीक वेळ आणि अनेक कामं — एकत्र नियोजन करा.','Shared resources, limited time and a practical plan for the day.'),button('newdaily',t('काम जोडा','New task')))+'<div class="notice green">'+icon('spark',20)+'<span>'+t('“सकाळी वीज नाही” निवडा. पंपाची कामं कशी बदलतात आणि का, ते खाली दिसेल.','Try “Morning power outage”. Watch the pump activities move and read the reason for every change.')+'</span></div><div class="scenario-picker">'+[['normal','sun','साधा दिवस','Normal day'],['power','bolt','सकाळी वीज नाही','Morning power outage'],['rain','rain','पावसाचा अंदाज','Rain forecast'],['labour','people','मजूर उपलब्ध नाही','No labour available']].map(([id,ic,mr,en])=>'<button class="scenario '+(ui.scenario===id?'active':'')+'" data-action="scenario" data-id="'+id+'" aria-pressed="'+(ui.scenario===id)+'">'+icon(ic,21)+t(mr,en)+'</button>').join('')+'</div><div class="planner-summary"><span class="summary-pill">'+icon('drop',17)+'<strong>1</strong> '+t('सामायिक पंप','shared pump')+'</span><span class="summary-pill">'+icon('people',17)+'<strong>1</strong> '+t('मजूर गट','labour crew')+'</span><span class="summary-pill">'+icon('clock',17)+'08:00 – 18:00</span><span class="summary-pill">'+icon('refresh',17)+'<strong>'+changed+'</strong> '+t('वेळांमध्ये बदल','time changes')+'</span></div><section class="panel"><div class="panel-header"><div><h2>'+t('सुचवलेलं वेळापत्रक','Your proposed schedule')+'</h2><p class="subtext">'+t('मान्य केल्यानंतरच आजच्या कामांच्या वेळा बदलतील.','Activities change only after you accept the schedule.')+'</p></div><span class="tag '+(C.conflicts(tasks)?'amber':'green')+'">'+C.conflicts(tasks)+' '+t('सध्याच्या वेळांचे conflicts','current time conflicts')+'</span></div><div class="table-scroll"><table><thead><tr><th>'+t('काम व प्लॉट','Activity & plot')+'</th><th>'+t('साधन','Resource')+'</th><th>'+t('वेळ','Schedule')+'</th><th>'+t('बदलाचं कारण','Why this plan?')+'</th></tr></thead><tbody>'+plan.map(task=>'<tr><td><strong>'+h(taskTitle(task))+'</strong><span class="cell-sub">'+plotName(plot(task.plotId))+' · '+task.duration+' '+t('मिनिटं','min')+'</span></td><td><span class="tag '+(task.resource==='pump'?'blue':'gray')+'">'+resource(task.resource)+'</span></td><td>'+(task.plannedTime?'<span class="'+(task.plannedTime!==task.time?'old-time':'')+'">'+task.time+'</span>'+(task.plannedTime!==task.time?'<span class="new-time">'+task.plannedTime+'</span>':''):'<span class="tag amber">'+(task.planStatus==='review'?t('पुन्हा तपासा','Needs review'):t('वेळ मिळाली नाही','Not scheduled'))+'</span>')+'</td><td class="reason-cell">'+reason(task.reason)+'</td></tr>').join('')+(!plan.length?'<tr><td colspan="4">'+t('आजची सर्व कामं पूर्ण झाली आहेत.','All activities for today are completed.')+'</td></tr>':'')+'</tbody></table></div><div class="planner-actions"><p>'+t('पिकाची प्रत्यक्ष गरज तपासूनच वेळापत्रक मान्य करा. पुनर्तपासणीची कामं आपोआप पुढे ढकलली जाणार नाहीत.','Check actual field needs before accepting. Activities marked for review are not automatically postponed.')+'</p>'+button('apply-plan',t('वेळापत्रक मान्य करा','Accept schedule'),'check','primary',plan.length?'':'disabled')+'</div></section><section class="panel section-space"><div class="panel-header"><h2>'+t('आजची सर्व कामं','All of today’s activities')+'</h2><span class="tag gray">'+tasks.filter(x=>x.done).length+' / '+tasks.length+' '+t('पूर्ण','done')+'</span></div>'+tasks.map(taskRow).join('')+'</section>';}
 function expenseRows(){const entries=state.expenses.filter(e=>!ui.expensePlot||e.plotId===ui.expensePlot).slice().sort((a,b)=>b.date.localeCompare(a.date));return entries.map(e=>'<tr><td><strong>'+h(lang==='en'&&e.noteEn?e.noteEn:e.note)+'</strong><span class="cell-sub">'+date(e.date)+'</span></td><td>'+plotName(plot(e.plotId))+'</td><td><span class="tag gray">'+category(e.category)+'</span></td><td class="nowrap"><strong>'+money(e.amount)+'</strong></td></tr>').join('')||'<tr><td colspan="4">'+t('या प्लॉटसाठी खर्चाची नोंद नाही.','No expenses recorded for this plot.')+'</td></tr>';}
 function expenses(){const total=C.totals(state.expenses,state.sales,ui.expensePlot),cats=['seeds','fertilizer','labour','water','selling','other'],values=cats.map(c=>({c,value:state.expenses.filter(e=>e.category===c&&(!ui.expensePlot||e.plotId===ui.expensePlot)).reduce((a,e)=>a+e.amount,0)})).filter(x=>x.value),hasSales=state.sales.some(x=>!ui.expensePlot||x.plotId===ui.expensePlot);return pageHeading(t('प्रत्येक रुपयाचा स्पष्ट हिशोब','A LITTLE CLARITY FOR EVERY RUPEE'),t('खर्च आणि बिलं','Expenses & bills'),t('प्रत्येक पिकासाठी केलेला खर्च एकाच ठिकाणी ठेवा.','Know what went into each crop, without losing a single bill.'),button('add-expense',t('खर्च जोडा','Add expense'),'plus'))+'<div class="metric-strip"><div class="panel metric"><small>'+t('नोंदवलेला एकूण खर्च','Total recorded expenses')+'</small><strong>'+money(total.spent)+'</strong></div><div class="panel metric"><small>'+t('नोंदवलेली विक्री','Recorded sales revenue')+'</small><strong>'+money(total.revenue)+'</strong></div><div class="panel metric green-metric"><small>'+t('विक्री वजा नोंदवलेला खर्च','Sales less recorded costs')+'</small><strong>'+(hasSales?money(total.net):'—')+'</strong>'+(!hasSales?'<p class="caption">'+t('विक्रीची नोंद केल्यावर दिसेल.','Available after a sale is recorded.')+'</p>':'')+'</div></div><div class="expense-layout"><section class="panel"><div class="panel-header"><h2>'+t('खर्चाच्या नोंदी','Expense records')+'</h2><button class="text-btn" data-action="export">'+icon('download',15)+'CSV</button></div><div class="toolbar" style="padding:0 22px"><select class="filter-select" id="expense-filter" aria-label="'+t('प्लॉटनुसार खर्च','Filter expenses by plot')+'"><option value="">'+t('सर्व प्लॉट्स','All plots')+'</option>'+plotOptions(ui.expensePlot)+'</select><span class="pill-note">'+t('नवीन नोंदी साठवल्या जातात','New records are saved locally')+'</span></div><div class="table-scroll"><table><thead><tr><th>'+t('खर्च','Expense')+'</th><th>'+t('प्लॉट','Plot')+'</th><th>'+t('प्रकार','Category')+'</th><th>'+t('रक्कम','Amount')+'</th></tr></thead><tbody>'+expenseRows()+'</tbody></table></div></section><div class="column-stack"><section class="bill-callout">'+icon('receipt',27)+'<span class="tag amber" style="float:right">'+t('बिलाचा फोटो','Bill photo')+'</span><h3>'+t('बिलाच्या फोटोवरून खर्चाची नोंद','From a bill to a crop expense')+'</h3><p>'+t('बिलातील तपशील तपासा, योग्य प्लॉट निवडा आणि पुष्टी करून खर्च जोडा.','Review the bill, choose its plot and confirm the expense.')+'</p>'+button('upload-bill',t('बिलाचा फोटो वापरा','Try the bill'),'receipt','dark')+'<button class="text-btn" data-action="upload-bill" style="margin-top:10px;display:flex">'+t('स्वतःचा फोटो जोडून तपशील भरा','Add my bill photo & fill details')+'</button></section><section class="panel panel-pad"><h2>'+t('खर्च कुठे झाला?','Where did it go?')+'</h2>'+values.map((x,i)=>'<div class="expense-bar"><div class="expense-bar-head"><span>'+category(x.c)+'</span><strong>'+money(x.value)+'</strong></div><div class="progress"><span style="width:'+(total.spent?x.value/total.spent*100:0)+'%;background:'+['#72a36d','#afbc7a','#d3b864','#8eafb2','#ac9ab7','#bdab92'][i%6]+'"></span></div></div>').join('')+'<p class="caption">'+t('हे नोंदवलेल्या रकमांवर आधारित आहे.','Calculated from your recorded amounts.')+'</p></section></div></div>';}
 const markets=state.quotes||[];
 function quoteForm(){
   return '<button class="btn btn-secondary" data-action="quote">'+t('बाजार व दर जोडा','Add market quote')+'</button>'+
   markets.map((m,i)=>'<p>'+h(m.mr)+' · '+money(m.price)+' · '+n(m.distance)+' km <button class="text-btn" data-action="remove-quote" data-id="'+i+'">'+t('काढा','Remove')+'</button></p>').join('');
 }
 function marketResults(){if(!markets.length||!ui.q||ui.freight===''||ui.commission==='')return '<p>'+t('बाजार, प्रमाण आणि खर्च भरा.','Enter rates, quantity and costs.')+'</p>';const entries=C.marketReturns(markets,ui.q,ui.freight,ui.commission);if(!entries.length)return'<div class="notice" style="margin:20px">'+t('प्रमाण ० पेक्षा जास्त, वाहतूक खर्च ० किंवा अधिक आणि कमिशन ०–१००% भरा.','Enter a positive quantity, nonnegative transport rate and 0–100% commission.')+'</div>';const best=entries[0];return'<div class="table-scroll"><table><thead><tr><th>'+t('बाजार','Market')+'</th><th>'+t('दर / क्विंटल','Your rate / quintal')+'</th><th>'+t('वाहतूक खर्च','Transport')+'</th><th>'+t('कमिशन','Commission')+'</th><th>'+t('अंदाजित हातातील रक्कम','Estimated amount retained')+'</th></tr></thead><tbody>'+entries.map((m,i)=>'<tr class="'+(!i?'market-row-best':'')+'"><td><strong>'+h(m[lang])+'</strong><span class="cell-sub">'+m.distance+' km · '+t('अंतर','distance')+'</span></td><td>'+money(m.price)+'</td><td>'+money(m.transport)+'</td><td>'+money(m.fee)+'</td><td><strong class="'+(!i?'green-text':'')+'">'+money(m.net)+'</strong>'+(!i?'<span class="cell-sub"><span class="tag green">'+t('या गृहितकांनुसार सर्वाधिक','Highest with these inputs')+'</span></span>':'')+'</td></tr>').join('')+'</tbody></table></div><div class="best-result" style="margin-top:20px"><span class="best-result-label">'+t('दिलेल्या खर्चानुसार तुलना','COMPARISON WITH YOUR INPUTS')+'</span><div class="best-result-value">'+h(best[lang])+' · '+money(best.net)+'</div><p>'+t('विक्री रक्कम − वाहतूक − कमिशन. हा निव्वळ शेतीनफा नाही; उत्पादनाचा खर्च अजून वजा केलेला नाही.','Sale value minus transport and commission. This is not farm profit; production costs have not been deducted.')+'</p></div>';}
 function market(){return pageHeading(t('भावासोबत खर्चही महत्त्वाचा','LOOK BEYOND THE HEADLINE PRICE'),t('बाजार आणि विक्री','Markets & sales'),t('कुठे विकल्यावर किती रक्कम उरेल, ते तुलना करून पाहा.','Compare what might be retained after the cost of selling.'),button('add-sale',t('विक्री नोंदवा','Record a sale'),'plus'))+'<div class="notice" style="margin-bottom:20px">'+icon('flask',20)+'<span>'+t('एकाच पिकाचे बाजारदर आणि अंतर भरा.','Enter quotes for the same crop.')+'</span></div><section class="panel panel-pad">'+quoteForm()+'<div class="market-inputs"><div class="form-field"><label for="market-q">'+t('विक्रीचं प्रमाण (क्विंटल)','Quantity (quintals)')+'</label><input id="market-q" type="number" min="0.01" max="100000" step="0.1" inputmode="decimal" value="'+h(ui.q)+'"></div><div class="form-field"><label for="market-freight">'+t('वाहतूक ₹ / km','Transport ₹ / km')+'</label><input id="market-freight" type="number" min="0" max="10000" inputmode="decimal" value="'+h(ui.freight)+'"></div><div class="form-field"><label for="market-commission">'+t('कमिशन (%)','Commission (%)')+'</label><input id="market-commission" type="number" min="0" max="100" step="0.1" inputmode="decimal" value="'+h(ui.commission)+'"></div></div><div id="market-results">'+marketResults()+'</div></section><div class="market-grid"><section class="panel panel-pad"><h2>'+t('हा हिशोब कसा होतो?','How is this calculated?')+'</h2><p class="subtext" style="margin-top:13px">'+t('विक्री रक्कम = प्रमाण × बाजारभाव<br>वाहतूक = दिलेलं अंतर × प्रति km खर्च<br>हातातील रक्कम = विक्री − वाहतूक − कमिशन','Sale value = quantity × quoted price<br>Transport = entered distance × cost per km<br>Amount retained = sale − transport − commission')+'</p></section><section class="panel"><div class="panel-header"><h2>'+t('विक्रीचा इतिहास','Recorded sales')+'</h2></div>'+state.sales.slice().reverse().slice(0,4).map(s=>'<div class="crop-mini"><span class="stat-icon gold">'+icon('rupee',18)+'</span><div class="crop-mini-main"><div class="crop-mini-top"><span>'+plotName(plot(s.plotId))+'</span><span>'+money(s.quantity*s.price)+'</span></div><div class="crop-mini-sub">'+n(s.quantity)+' '+t('क्विंटल','quintals')+' · '+date(s.date)+'</div></div></div>').join('')+(!state.sales.length?'<div class="inline-empty">'+t('अजून विक्री नोंदवलेली नाही. “विक्री नोंदवा” निवडून हिशोब करून पाहा.','No sales recorded yet. Choose “Record a sale” to try the ledger.')+'</div>':'')+'</section></div>';}
 function reply(question){const q=question.toLowerCase();if(/खर्च|expense|cost|खरच|kharch/.test(q)){const a=C.totals(state.expenses,state.sales);return t('तुमचा नोंदवलेला एकूण खर्च '+money(a.spent)+' आहे.\nही रक्कम '+state.expenses.length+' नोंदींमधून मोजली आहे.\n“खर्च व बिलं” मध्ये पिकानुसार हिशोब पाहता येईल.','Your recorded expenses total '+money(a.spent)+' across '+state.expenses.length+' entries.\nOpen Expenses & bills for a plot-by-plot breakdown.');}if(/काम|task|today|plan|kaam/.test(q)){const a=state.tasks.filter(x=>x.date===TODAY&&!x.done);return a.length?t('आजची बाकी कामं:\n','Still on your list today:\n')+a.map(x=>x.time+' · '+taskTitle(x)).join('\n')+t('\nवेळा बदलण्यासाठी “कामांचं नियोजन” पाहा.','\nOpen Activity planner to review the schedule.'):t('आजची सर्व नोंदवलेली कामं पूर्ण झाली आहेत!','All of your recorded activities for today are complete!');}if(/पीक|पिक|crop|plot|प्लॉट|शेत|shet/.test(q))return t('तुमच्या शेतातली पिकं:\n','Your recorded crop cycles:\n')+state.plots.map(p=>crop(p.crop).emoji+' '+crop(p.crop).name+' · '+n(p.area)+' '+t('एकर','acres')).join('\n');if(/बाजार|market|भाव|sell|विक्री/.test(q)){const best=C.marketReturns(markets,ui.q,ui.freight,ui.commission)[0];return best&&ui.freight!==''&&ui.commission!==''?best.mr+' · '+money(best.net):t('बाजार विभागात दर, प्रमाण आणि खर्च भरा.','Enter market rates and costs.');}return t('मी या ॲपमधील तुमच्या नोंदींबद्दल मदत करू शकतो.\n“आजची कामं”, “माझा खर्च”, “माझी पिकं” किंवा “बाजार तुलना” विचारा.\nरोगनिदान किंवा उपचारांसाठी कृषितज्ज्ञांचा सल्ला घ्या.','I can help with records in this app.\nTry “today’s tasks”, “my expenses”, “my crops” or “market comparison”.\nFor diagnosis or treatment, consult an agricultural expert.');}
 function assistant(){if(!ui.messages.length)ui.messages.push({role:'bot',text:t('नमस्कार! मी तुमचा कृषीसाथी. 🌱\nतुमच्या कामांची यादी, खर्च किंवा पिकांच्या नोंदींबद्दल विचारा.','Hello! I’m your KrishiSaathi. 🌱\nAsk about your activities, recorded expenses or crops.')});return agentHeader()+'<div class="chat-shell"><section class="panel chat-panel"><div class="messages" id="messages" role="log" aria-live="polite">'+ui.messages.map(m=>'<div class="message '+m.role+'">'+h(m.text)+'</div>').join('')+'</div>'+offer()+(waiting?'<p class="agent-wait">'+t('तपासत आहे…','Checking…')+'</p>':'')+'<form class="chat-compose" id="chat-form"><label class="skip-link" for="chat-input">'+t('तुमचा प्रश्न','Your question')+'</label><input id="chat-input" name="question" maxlength="400" placeholder="'+t('आजची कामं कोणती आहेत?','What’s on my list today?')+'" required autocomplete="off"><button class="icon-btn" type="button" data-action="voice" aria-label="'+t('बोलून विचारा','Ask using your voice')+'">'+icon('mic',19)+'</button><button class="btn btn-primary" type="submit" aria-label="'+t('प्रश्न पाठवा','Send question')+'">'+icon('send',18)+'</button></form><p class="speech-note">'+t('आवाजाची सुविधा फोन आणि मायक्रोफोन परवानगीवर अवलंबून आहे. टाइप करून नेहमी वापरता येईल.','Voice depends on phone support and microphone permission. Typing is always available.')+'</p></section><div class="column-stack"><section class="panel"><div class="panel-header"><h2>'+t('असं विचारून पाहा','Try asking a question')+'</h2></div><div class="chat-ideas">'+[['calendar','आजची कामं कोणती?','What are my tasks today?'],['wallet','माझा एकूण खर्च किती?','What are my total expenses?'],['crop','माझी पिकं कोणती?','Which crops am I growing?'],['store','बाजारभाव तुलना दाखव','Show a market comparison']].map(([ic,mr,en])=>'<button class="chat-idea" data-action="ask" data-question="'+h(t(mr,en))+'">'+icon(ic,19)+t(mr,en)+'</button>').join('')+'</div></section><section class="notice green">'+icon('info',20)+'<span>'+t('प्रश्न ओळखण्यासाठी TF-IDF आणि जवळचा नमुना वापरतो. गणित फोनवर होतं.','TF-IDF and nearest-example matching select the tool. Calculations stay on the phone.')+'</span></section></div></div>';}
 function render(){if(!state.profile||blocked)return welcome();const hash=location.hash.slice(1);if(navs.some(n=>n[0]===hash))ui.view=hash;document.documentElement.lang=lang;document.title=t('कृषीसाथी · ','KrishiSaathi · ')+navLabel(ui.view);const views={dashboard,farm,planner,expenses,market,assistant};$('#app').innerHTML='<div class="app-shell"><div class="mobile-overlay '+(ui.menu?'visible':'')+'" data-action="menu"></div><aside class="sidebar '+(ui.menu?'open':'')+'"><a class="brand" href="#dashboard" aria-label="KrishiSaathi overview"><img src="./mark.svg" alt=""><div><div class="brand-name">'+t('कृषीसाथी','KrishiSaathi')+'</div><div class="brand-tag">'+t('तुमच्या शेतीचा सोबती','GROW WITH CONFIDENCE')+'</div></div></a><div class="sidebar-caption">'+t('तुमची शेती','YOUR WORKSPACE')+'</div><nav aria-label="'+t('मुख्य विभाग','Main navigation')+'">'+navs.map(([view,ic,mr,en])=>'<a class="nav-item '+(ui.view===view?'active':'')+'" href="#'+view+'" '+(ui.view===view?'aria-current="page"':'')+'>'+icon(ic,19)+'<span>'+t(mr,en)+'</span>'+(view==='planner'?'<span class="nav-badge">'+state.tasks.filter(x=>!x.done&&x.date===TODAY).length+'</span>':'')+'</a>').join('')+'</nav><div class="sidebar-bottom"><div class="tour-card"><div class="small-label">'+t('आधी वापरून पाहा','GET TO KNOW YOUR FARM')+'</div>'+icon('crop',26)+'<p>'+t('शेत नोंदवा. कामं ठरवा.<br>खर्चाचा हिशोब ठेवा.','A home for your plots,<br>plans and everyday progress.')+'</p><button data-action="guide">'+t('मार्गदर्शक','Quick guide')+'</button></div><div class="sidebar-foot">'+icon('shield',15)+'<span>'+t('तुमच्या नोंदी, तुमच्या जवळ','Your records, close to home')+'</span></div></div></aside><div class="workspace"><header class="topbar"><button class="icon-btn mobile-menu" data-action="menu" aria-label="'+t('विभाग उघडा','Open navigation')+'" aria-expanded="'+ui.menu+'">'+icon('menu',21)+'</button><a class="mobile-brand" href="#dashboard"><img src="./mark.svg" alt="">'+t('कृषीसाथी','KrishiSaathi')+'</a><div class="topbar-crumb">'+icon('map',17)+'<span>'+t('माझं शेत','My workspace')+'</span>'+icon('chevron',12)+'<strong>'+navLabel(ui.view)+'</strong></div><div class="topbar-right"><button class="lang-btn" data-action="language" aria-label="'+t('Switch to English','मराठी भाषा निवडा')+'">'+icon('globe',15)+' '+t('English','मराठी')+'</button><button class="icon-btn notification-btn" data-action="notifications" aria-label="'+t('सूचना','Notifications')+'">'+icon('bell',18)+'</button><div class="topbar-user"><div class="avatar">🌱</div><div class="user-text">'+h(state.profile.farmer)+'<small>'+(state.personal?t('माझं शेत','My farm'):t('माझं नमुना शेत','My sample farm'))+'</small></div></div></div></header><main class="content" id="main" tabindex="-1"><div class="view">'+(ui.view==='planner'?tools():'')+(orphaned().length&&!['dashboard','farm'].includes(ui.view)?summary():views[ui.view]())+'</div><footer class="app-footer"><span>'+icon('shield',13)+t('नोंदी या फोनवर साठवल्या जातात.','Records stay on this phone.')+'</span><button data-action="about">'+t('ॲपची माहिती','About the app')+'</button></footer></main></div></div><nav class="mobile-bottom" aria-label="'+t('पटकन विभाग निवडा','Quick navigation')+'">'+[['dashboard','grid','आढावा','Home'],['farm','map','माझी शेती','Farm'],['planner','calendar','कामं','Plan'],['expenses','wallet','खर्च','Costs']].map(([v,ic,mr,en])=>'<a href="#'+v+'" class="'+(ui.view===v?'active':'')+'">'+icon(ic,20)+t(mr,en)+'</a>').join('')+'</nav>'+mitraCorner();}
 function modal(title,desc,body){const d=$('#modal');d.innerHTML='<div class="modal-head"><div><h2 id="modal-title">'+title+'</h2><p>'+desc+'</p></div><button class="icon-btn" data-action="close-modal" aria-label="'+t('बंद करा','Close dialog')+'">'+icon('close',18)+'</button></div><div class="modal-body">'+body+'</div>';d.setAttribute('aria-labelledby','modal-title');if(!d.open)d.showModal();}
 function closeModal(){if(training){training=false;native('wake','off')}const d=$('#modal');if(d.open)d.close();ui.billImage='';ui.healthImage='';}
 function field(label,name,value='',type='text',attributes=''){return'<div class="form-field"><label for="f-'+name+'">'+label+'</label><input id="f-'+name+'" name="'+name+'" type="'+type+'" value="'+h(value)+'" '+attributes+'></div>';}
 function actions(label){return'<p class="error" id="form-error" role="alert"></p><div class="modal-actions"><button type="button" class="btn btn-secondary" data-action="close-modal">'+t('रद्द करा','Cancel')+'</button><button class="btn btn-primary" type="submit">'+icon('check',17)+label+'</button></div>';}
 function showPlot(id=''){const p=id?plot(id):null;modal(p?t('प्लॉटची माहिती बदला','Edit plot'):t('तुमचा प्लॉट जोडा','Add your plot'),t('पिकाचा प्रवास इथून सुरू होतो.','Every growing season starts with a little context.'),'<form id="plot-form" data-id="'+h(id)+'"><div class="form-grid">'+field(t('प्लॉटचं नाव','Plot name'),'name',p?(lang==='en'&&p.nameEn?p.nameEn:p.name):'','text','required maxlength="60" autocomplete="off"')+field(t('क्षेत्रफळ (एकर)','Area (acres)'),'area',p?.area||'','text','required inputmode="decimal"')+'<div class="form-field"><label for="f-crop">'+t('पीक','Crop')+'</label><select id="f-crop" name="crop" required><option value="">—</option>'+Object.keys(crops).map(k=>'<option value="'+k+'" '+(p?.crop===k?'selected':'')+'>'+crop(k).emoji+' '+crop(k).name+'</option>').join('')+'</select></div>'+field(t('पेरणीची तारीख','Sowing date'),'sown',p?.sown||'','date','required max="'+TODAY+'"')+'<div class="form-field"><label for="f-stage">'+t('सध्याचा टप्पा','Current stage')+'</label><select id="f-stage" name="stage" required><option value="">—</option>'+[0,1,2,3].map(i=>'<option value="'+i+'" '+(p?.stage===i?'selected':'')+'>'+stageName(i)+'</option>').join('')+'</select></div>'+field(t('गाव / ठिकाण','Village / location'),'location',p?.location||state.profile.village,'text','required maxlength="80"')+'</div><p class="caption">'+t('उपलब्ध जमीन ','Available acres ')+n((Math.round(state.profile.total*100)-used(id))/100)+'</p>'+(orphaned().length?'<label><input type="checkbox" name="transfer" required>'+t('जुन्या नोंदी या प्लॉटला जोडा','Link previous records to this plot')+'</label>':'')+actions(t('प्लॉट सेव्ह करा','Save plot'))+'</form>');}
 function showExpense(sample=false,image=''){if(!state.plots.length)return showPlot();ui.billImage=image;const receipt=image?'<img class="image-preview" src="'+h(image)+'" alt="'+t('तुमच्या बिलाचा फोटो','Your bill photo')+'"><p class="caption" style="margin-bottom:18px">'+t('हा फोटो आपोआप वाचलेला नाही. खाली तपशील भरून खात्री करा.','This image has not been automatically read. Enter and verify the details below.')+'</p>':'';modal(t('नवीन खर्च नोंदवा','Record an expense'),t('कोणत्या पिकासाठी खर्च झाला ते निवडा.','Give every expense a place in your crop cycle.'),receipt+'<form id="expense-form" data-sample="'+sample+'"><div class="form-grid"><div class="form-field full"><label for="f-plotId">'+t('कोणत्या प्लॉटचा खर्च?','Which plot is this for?')+'</label><select id="f-plotId" name="plotId">'+plotOptions(ui.plot)+'</select></div>'+field(t('रक्कम (₹)','Amount (₹)'),'amount','','number','required min="1" max="100000000" step="0.01" inputmode="decimal"')+'<div class="form-field"><label for="f-category">'+t('खर्चाचा प्रकार','Category')+'</label><select id="f-category" name="category">'+['fertilizer','seeds','labour','water','other'].map(k=>'<option value="'+k+'">'+category(k)+'</option>').join('')+'</select></div>'+field(t('तारीख','Date'),'date',TODAY,'date','required')+field(t('तपशील','Description'),'note','','text','required maxlength="120"')+'</div>'+actions(t('खर्च सेव्ह करा','Save expense'))+'</form>');}
 function showSale(){if(!state.plots.length)return showPlot();const best=C.marketReturns(markets,ui.q,ui.freight,ui.commission)[0];modal(t('विक्रीचा हिशोब नोंदवा','Record a sale'),t('यातून केवळ नोंद तयार होते; प्रत्यक्ष खरेदी-विक्री होत नाही.','This creates a ledger entry, not an actual trade.'),'<form id="sale-form"><div class="form-grid"><div class="form-field full"><label for="f-plotId">'+t('कोणत्या प्लॉटचं पीक?','Which plot was harvested?')+'</label><select id="f-plotId" name="plotId">'+plotOptions(ui.plot)+'</select></div>'+field(t('प्रमाण (क्विंटल)','Quantity (quintals)'),'quantity','','number','required min="0.01" max="100000" step="0.01"')+field(t('दर (₹ / क्विंटल)','Price (₹ / quintal)'),'price','','number','required min="0.01" max="1000000" step="0.01"')+field(t('वाहतूक व कमिशन मिळून (₹)','Transport + commission (₹)'),'fees','','number','required min="0" max="100000000" step="0.01"')+field(t('विक्रीची तारीख','Sale date'),'date',TODAY,'date','required')+'</div><p class="caption">'+t('दिलेला विक्री खर्च खर्चाच्या नोंदीतही जोडला जाईल.','Selling costs will also be added to the expense ledger.')+'</p>'+actions(t('विक्री सेव्ह करा','Save sale'))+'</form>');}
 function showGuide(){modal(t('कृषीसाथी कसा वापरायचा?','How does KrishiSaathi work?'),t('या चार कृती स्वतः करून पाहा.','Try these four small steps for yourself.'),[['map','farm','शेतकरी प्लॉट जोडतो','Add a plot','पीक, क्षेत्रफळ आणि पेरणीची तारीख नोंदवा.','Enter a crop, area and sowing date.'],['calendar','planner','आजची कामं आणि बदललेला प्लॅन','Explore a changing schedule','“सकाळी वीज नाही” निवडा आणि नवीन वेळा मान्य करा.','Choose “Morning power outage” and accept a revised schedule.'],['receipt','expenses','बिलातून पिकाचा खर्च','Turn a bill into a crop expense','बिलाचा फोटो तपासा आणि पुष्टी करून खर्च सेव्ह करा.','Review the bill, choose a plot and confirm.'],['store','market','विक्रीपूर्वी बाजारांची तुलना','Compare before selling','प्रमाण बदला आणि खर्च वजा केल्यावर किती उरतं ते पाहा.','Change the quantity and compare the amount retained after costs.']].map(([ic,v,mr,en,dm,de])=>'<div class="guide-step"><div class="guide-icon">'+icon(ic,21)+'</div><div><h3>'+t(mr,en)+'</h3><p>'+t(dm,de)+'</p><button class="text-btn" data-action="guide-go" data-id="'+v+'">'+t('हे करून पाहा','Try this step')+'</button></div></div>').join('')+'<div class="modal-actions"><button class="btn btn-primary" data-action="guide-go" data-id="farm">'+t('माझी शेती उघडा','Explore my farm')+'</button></div>');}
 function showAbout(){modal(t('माझं शेत','My farm'),'Krishi Saathi',t('नोंदी या फोनवर आहेत.','Records stay on this phone.'))}
 function showNotifications(){const pending=state.tasks.filter(x=>!x.done&&x.date===TODAY);modal(t('तुमच्या सूचना','Your notifications'),t('App मधील कामांच्या आठवणी.','Activity reminders inside this app.'),'<div class="notice" style="margin-bottom:12px">'+icon('cloud',18)+h(forecast())+'</div>'+pending.map(x=>'<div class="history-row">'+icon('calendar',16)+'<span><strong>'+h(x.time)+' · '+h(taskTitle(x))+'</strong><br>'+plotName(plot(x.plotId))+'</span></div>').join('')+(!pending.length?'<p class="subtext">'+t('आजची सर्व कामं पूर्ण!','Everything on today’s list is complete!')+'</p>':'')+'<div class="modal-actions"><button class="btn btn-primary" data-action="guide-go" data-id="planner">'+t('कामं पाहा','View activities')+'</button></div>');}
const TRAINING={
 "tasks":["what’s on my list today","what do I need to do today","आज काय काम आहे","आजची कामे सांगा","आजची कामं सांगा","today tasks","what are my tasks today","remaining jobs","pending work","my tasks","next task","आजची कामं कोणती","आज काय करायचं","कामे बाकी","माझी कामं","आजची कामे","आज कोणती कामे आहेत","पुढचं काम","aaj kay karu","aajchi kame","mazi kaam","aaj kam kay ahe","pending kaam"],
 "plan":["आजचा प्लॅन बनव","प्लॅन","plan","plan my day","schedule","reschedule my tasks","fix clashes","plan today's tasks","pump conflict","replan","adjust schedule","वेळापत्रक","कामांचं नियोजन करा","आजचं नियोजन","कामांची वेळ बदल","पंपाची वेळ","वेळा बदला","कामाचे नियोजन","velapatrak","kamache niyojan","aajcha plan","plan banav","vel badal"],
 "expenses":["expenses","my total expenses","how much have I spent","total cost","spending","expense report","माझा खर्च किती","एकूण खर्च","किती पैसे खर्च झाले","खर्च","खरच","kharch","ekun kharch kiti","kiti kharcha zala","maza kharch"],
 "balance":["profit","sales","income","net balance","revenue","cash flow","profit and loss","how much did I earn","नफा","नफा तोटा","उत्पन्न","विक्री","किती मिळाले","विक्री आणि खर्च","हिशोब","nafa kiti","utpanna","hishob","vikri"],
 "weather":["weather","forecast","today's weather","will it rain","rain probability","temperature","हवामान","पाऊस","आज पाऊस पडेल का","आजचं हवामान","तापमान","पावसाची शक्यता","paus","aaj paus padel ka","havaman","aajche hawaman"],
 "crops":["crops","which crops am i growing","my plots","my fields","crop list","माझी पिकं कोणती","पिके","प्लॉट","माझं शेत","लागवड","mazi pike","pik","maze shet","plot"],
 "market":["market comparison","compare markets","market price","market rates","tomato price","बाजारभाव तुलना दाखव","बाजारभाव","भाव","बाजार तुलना","बाजार","bajar bhav","bajarbhav","bhav","market"],
 "newtask":["new task","add task","काम जोडा","नवं काम","add a task","create reminder","set reminder","new daily task","add daily task","नवीन काम जोडा","काम नोंदवा","रोजचं काम जोडा","आठवण करून दे","रिमाइंडर लाव","kam jod","navin kam","reminder lav","kam add kar"]
}
;
const terms=text=>{
 const result=new Set();
 for(const raw of text.toLowerCase().normalize('NFC').match(/[a-z0-9\u0900-\u097f]+/g)||[]){
   if(['माझा','माझी','माझ्या','किती','मला','आहे','आहेत','काय','the','my','is','are','what','how','much','maza','kiti'].includes(raw))continue;
   result.add('='+raw);
   const w='^'+raw+'$';
   for(let i=0;i+2<w.length;i++)result.add(w.slice(i,i+3));
 }
 return [...result];
};
const examples=Object.entries(TRAINING).flatMap(([intent,qs])=>qs.map(q=>[intent,terms(q)]));
const frequencies=new Map();
for(const [,row] of examples)for(const f of row)frequencies.set(f,(frequencies.get(f)||0)+1);
const mass=row=>row.reduce((sum,f)=>sum+(frequencies.has(f)?(1+Math.log((1+examples.length)/(1+frequencies.get(f))))**2:16),0);
function classify(text){
 if(/disease|pesticide|medicine|diagnos|रोग|औषध|फवारणी|विष|कीटक/i.test(text))return 'unknown';
 const query=terms(text),size=mass(query),scores={};
 if(!size)return 'unknown';
 for(const [intent,row] of examples){
   const score=mass(row.filter(k=>query.includes(k)))/Math.sqrt(size*mass(row));
   scores[intent]=Math.max(score,scores[intent]||0);
 }
 const [a,b]=Object.keys(scores).sort((x,y)=>scores[y]-scores[x]);
 return scores[a]<.42||scores[a]-scores[b]<.06?'unknown':a;
}
let session='',waiting=null,proposal=null,serial=0,mode='local';
const source=()=>mode==='server'?t('सर्व्हर','Server'):mode==='fallback'?t('सर्व्हर उपलब्ध नाही · फोनवर उत्तर','Server unavailable · On device'):t('फोनवर','On device');
function agentHeader(){
 return '<section class="agent-head"><div class="agent-top"><span>'+icon('crop',26)+'</span><div><b>'+t('मित्रा AI','Mitra AI')+'</b><small>'+t('तुमचा शेती सहाय्यक','Farm assistant')+'</small></div><button data-action="connect">'+icon('globe',15)+' '+(session?t('जोडणी तोडा','Disconnect'):t('सर्व्हर जोडा','Connect server'))+'</button></div><p>'+
 (state.personal?t('तुमच्या नोंदी','My records'):t('नमुना नोंदी','Sample records'))+' · '+date(TODAY,true)+'</p></section>'+
 '<button class="voice-short" data-action="mitra-menu">'+icon('mic',18)+t('हे मित्र · आवाज सेटिंग','Hey Mitra · Voice settings')+'</button><div class="agent-picks">'+[['calendar','वेळापत्रक','Schedule'],['cloud','हवामान','Weather'],['wallet','हिशोब','Balance'],['plus','काम जोडा','New task']].map(([ic,m,e])=>'<button data-action="ask" data-question="'+t(m,e)+'">'+icon(ic,17)+t(m,e)+'</button>').join('')+'</div>';
}
function offer(){
 if(!proposal)return '';
 return '<div class="offer"><b>'+t('वेळ बदलण्याचा प्रस्ताव','Proposed schedule')+'</b>'+
 proposal.moves.map(x=>'<p>'+h(taskTitle(x))+' · '+plotName(plot(x.plotId))+'<br>'+h(x.time)+' → <strong>'+h(x.plannedTime)+'</strong>'+(x.daily?t(' · रोज',' · daily'):'')+'</p>').join('')+
 '<small>'+t('रोजच्या कामाची नवीन वेळ पुढील दिवसांनाही लागू होईल.','Changes to daily tasks also apply on future days.')+'</small><div class="rowkit"><button class="btn btn-primary" data-action="approve-agent">'+t('बदल मंजूर','Approve')+'</button><button class="btn btn-secondary" data-action="cancel-agent">'+t('रद्द करा','Cancel')+'</button></div></div>';
}
const activeTasks=()=>state.tasks.filter(x=>x.date===TODAY&&!x.done);
function currentWeather(){
 return report&&report.current.time.slice(0,10)===TODAY&&Date.now()-reportFetched<3600000?report:null;
}
function weatherNote(){
 const r=currentWeather();
 return r?place.label+' · '+forecast()+'\nOpen-Meteo · '+r.current.time.replace('T',' '):t('आजचा ताजा अंदाज नाही. आढाव्यात गाव निवडून हवामान अपडेट करा.','No recent forecast for today. Choose a town and refresh on Home.');
}
function propose(){
 const now=new Date(),minute=now.getHours()*60+now.getMinutes();
 const tasks=activeTasks(),weather=currentWeather();
 if(!tasks.length)return t('आज कोणतंही काम बाकी नाही.','No tasks pending today.');
 const review=weather&&weather.daily.precipitation_probability_max[0]>=60&&tasks.some(x=>x.kind==='irrigation');
 if(review)return weatherNote()+'\n'+t('पावसाची शक्यता ६०% किंवा जास्त आहे. सिंचनाचा निर्णय घेण्याआधी माती तपासा. वेळा बदललेल्या नाहीत.','Rain chance is at least 60%. Review soil conditions before rescheduling irrigation. No times changed.');
 const begin=Math.max(480,Math.ceil((minute+1)/5)*5);
 const desired=tasks.map(x=>({...x,time:C.clock(Math.max(begin,C.minutes(x.time)))}));
 const proposed=C.plan(desired,ui.scenario);
 const info=t('स्रोत: आजची अपूर्ण कामं · पंप / मजूर / स्वतः · 08:00–18:00','Source: pending tasks · pump / labour / owner · 08:00–18:00')+' · '+ui.scenario+'\n'+weatherNote();
 if(proposed.some(x=>!x.plannedTime))return t('निवडलेल्या परिस्थितीत सर्व कामांना वेळ मिळत नाही. नियोजन विभागात तपासा.','No feasible schedule for every task. Review the planner scenario.')+'\n'+info;
 const moves=proposed.map(p=>({...tasks.find(x=>x.id===p.id),plannedTime:p.plannedTime})).filter(x=>x.time!==x.plannedTime);
 if(!moves.length)return t('वेळा बदलण्याची गरज नाही. एकाच साधनाची दोन कामं एकाच वेळी नाहीत.','No resource overlaps. No change needed.')+'\n'+info;
 proposal={moves,before:JSON.stringify(tasks),day:TODAY,scenario:ui.scenario,weather:weather?.current.time,expires:Date.now()+300000};
 return t('उशीर झालेली किंवा एकाच साधनावर अवलंबून असलेली कामं पुढे सुचवली आहेत. मंजुरी बाकी आहे.','Overdue or competing tasks can move to the next available slots. Awaiting approval.')+'\n'+info;
}
function decide(yes){
 const p=proposal;proposal=null;
 if(!yes||!p)return post(t('काही बदल केले नाहीत.','No changes made.'));
 const now=new Date();
 if(p.day!==localDay()||p.expires<Date.now()||p.scenario!==ui.scenario||p.before!==JSON.stringify(activeTasks())||p.weather!==currentWeather()?.current.time||p.moves.some(x=>C.minutes(x.plannedTime)<=now.getHours()*60+now.getMinutes()))
   return post(t('वेळ किंवा नोंदी बदलल्या. पुन्हा नियोजन करा.','Time or records changed. Request a fresh plan.'));
 const backup=JSON.stringify(state);
 for(const move of p.moves){
   const row=state.tasks.find(x=>x.id===move.id);
   row.time=move.plannedTime;
   log('मंजूर बदल '+move.time+' → '+row.time,'Approved change '+move.time+' → '+row.time,row.plotId);
 }
 if(!persist()){state=JSON.parse(backup);return post(t('बदल सेव्ह झाले नाहीत.','Unable to save changes.'))}
 post(t('वेळा बदलल्या. नियोजन विभागात पाहा.','Times updated. See Planner.'));
}
function clarify(q){
 const patterns={tasks:/काम|task|आजचे काम|आजचं काम|aajch[iya]+ ka+m/i,expenses:/खर्च|kharch|spent|expenses?/i,weather:/rain|weather|paus|पाऊस|हवामान/i,balance:/profit|income|नफा|उत्पन्न|विक्री/i,market:/भाव|market|mandi/i,plan:/शेड्युल|नियोजन|वेळापत्रक|schedule|plan/i,crops:/पिकं|पिके|पीक|crops?|plots?/i};
 const matches=Object.keys(patterns).filter(k=>patterns[k].test(q));
 return matches.length===1?matches[0]:'unknown'
}
function answer(intent,q){
 if(/disease|pesticide|medicine|diagnos|रोग|औषध|फवारणी|विष|कीटक/i.test(q))return t('मी रोगनिदान किंवा औषध सुचवत नाही. फोटो आणि निरीक्षण कृषितज्ज्ञांना दाखवा.','I cannot diagnose or prescribe. Show your photos and observations to a crop specialist.');
 if(orphaned().length)return t('प्रथम प्लॉट जोडा','Link your plot first');if(intent==='plan')return propose();
 if(intent==='weather')return weatherNote();
 if(intent==='newtask'){daily();if(!state.plots.length)return t('काम जोडण्यासाठी प्रथम प्लॉटची माहिती भरा.','Add your first plot to schedule a task.');return t('कामाचं नाव, वेळ आणि प्लॉट तपासून सेव्ह करा.','Review name, time and plot before saving.')}
 if(intent==='balance'||intent==='expenses'){
   if(/yesterday|last|मागील|गेल्या|कालचा|कालचं|week|आठवड/i.test(q))return t('आजचा, चालू महिन्याचा किंवा एकूण हिशोब विचारा.','Please ask about today, this month or all records.');
   const period=/today|आज|aaj/i.test(q)?TODAY:/month|महिन|mahina/i.test(q)?TODAY.slice(0,7):'';
   const within=x=>x.date.startsWith(period),expenses=state.expenses.filter(within),sales=state.sales.filter(within);
   const a=C.totals(expenses,sales);
   return (period||t('सर्व नोंदी','All records'))+' · '+t('खर्च','Expenses')+' ('+expenses.length+'): '+money(a.spent)+
     (intent==='expenses'?'':'\n'+t('विक्री','Sales')+' ('+sales.length+'): '+money(a.revenue)+'\n'+t('विक्री − खर्च','Sales − expenses')+' = '+money(a.net));
 }
 if(intent==='tasks'){
   const list=activeTasks().sort((a,b)=>a.time.localeCompare(b.time));
   return date(TODAY,true)+' · '+t('बाकी कामं','Pending tasks')+' ('+list.length+')\n'+list.map(x=>x.time+' · '+taskTitle(x)+' · '+plot(x.plotId).name).join('\n');
 }
 if(intent==='crops')return state.profile.village+' · '+n(state.profile.total)+t(' एकर',' acres')+'\n'+state.plots.map(x=>x.name+' · '+crop(x.crop).name+' · '+n(x.area)+t(' एकर',' acres')).join('\n');if(intent==='market')return reply(intent==='market'?'market':'crop');
 return t('प्रश्न स्पष्ट झाला नाही. “आजची कामं”, “हवामान”, “हिशोब” किंवा “वेळापत्रक” विचारा.','I’m unsure. Try tasks, weather, balance or schedule.');
}
function post(text){
 ui.messages.push({role:'bot',text});ui.messages=ui.messages.slice(-24);
 if(ui.view==='assistant'){render();const box=$('#messages');if(box)box.scrollTop=box.scrollHeight}
}
function finishAsk(id,intent,route){
 if(!waiting||waiting.id!==id)return;
 const q=waiting.q;waiting=null;mode=route;
 if(ui.view!=='assistant'){if(voiceReply){voiceReply=false;native('releaseMic')}return;}
 if(q==='__pair__'){if(route!=='server')session='';post(route==='server'?t('सर्व्हर जोडला आहे.','Server connected.'):t('जोडणी झाली नाही. कोड आणि USB तपासा.','Connection failed. Check code and USB.'));return}
 const chosen=/एकर|जमीन|acre|jamin|sheti kiti/i.test(q)?'crops':intent;
 const result=answer(chosen==='unknown'?clarify(q):chosen,q);
 if(voiceReply){voiceReply=false;native('speak',JSON.stringify({lang,text:result}))}
 post(result+'\n\n'+source()+' · '+(state.personal?t('माझ्या नोंदी','Personal records'):t('नमुना नोंदी','Sample records')));
}
window.agentResult=(id,intent)=>{
 if(waiting?.id!==id)return;
 if(intent==='unknown'||Object.prototype.hasOwnProperty.call(TRAINING,intent))finishAsk(id,intent,'server');
 else finishAsk(id,classify(waiting.q),'fallback');
};
function sendQuestion(question){
 let q=String(question).trim().slice(0,400);if(!q||waiting)return;
 q=q.replace(/^(?:hey|hi|हे|ए|ऐ|अरे)[, ]+(?:mitra|mithra|मित्रा|मित्र)(?:[ ,.!?।]+|$)/i,'').trim();
 if(!q||/^(hello|hi|namaskar|नमस्कार|मित्रा|mitra)[!.? ]*$/i.test(q)){
   const greeting=t('हो, सांगा. आजची कामं, हवामान किंवा खर्च विचारू शकता.','Go ahead. Ask about today’s tasks, weather or expenses.');
   if(voiceReply){voiceReply=false;native('speak',JSON.stringify({lang,text:greeting}))}
   post(greeting);return;
 }
 if(/योजना|प[िी]क\s*विमा|पीएम\s*किसान|महाडीबीटी|yojana|scheme|p[i e]+k\s*[vb]ima|crop insurance|mahadbt|pm[- ]?kisan/i.test(q)){
   proposal=null;
   const hint=t('योजना विभाग उघडला आहे. नवीन माहितीसाठी योजनांच्या सूचना सुरू करा.','Schemes are open. Enable alerts to receive updates.');
   if(voiceReply){voiceReply=false;native('speak',JSON.stringify({lang,text:hint}))}
   post(hint);window.openSchemes();return;
 }
 if(asksForRecords(q)){
   proposal=null;
   const hint=t('उतारा पाहण्यासाठी महाभूलेख निवडा. डिजिटल स्वाक्षरीच्या प्रतीसाठी दुसरा पर्याय निवडा.','Choose Mahabhulekh to view records or the second option for a signed copy.');
   if(voiceReply){voiceReply=false;native('speak',JSON.stringify({lang,text:hint}))}
   post(hint);openRecords();return;
 }
 roll();proposal=null;const id=++serial;waiting={id,q};
 ui.messages.push({role:'user',text:q});
 if(!session)return finishAsk(id,classify(q),'local');
 render();
 native('agent',JSON.stringify({id,question:q,token:session}));
 setTimeout(()=>window.agentResult(id,''),8000);
}

 function exportExpenses(){if(orphaned().length)return showPlot();const items=state.expenses.filter(e=>!ui.expensePlot||e.plotId===ui.expensePlot);const rows=[['Date','Plot','Crop','Category','Description','Amount INR'],...items.map(e=>[e.date,lang==='en'&&plot(e.plotId).nameEn?plot(e.plotId).nameEn:plot(e.plotId).name,crop(plot(e.plotId).crop).name,category(e.category),lang==='en'&&e.noteEn?e.noteEn:e.note,e.amount])];native('csv','\uFEFF'+rows.map(row=>row.map(C.csvCell).join(',')).join('\r\n'));}
 async function imageData(file){if(!['image/jpeg','image/png','image/webp'].includes(file.type))throw Error(t('JPG, PNG किंवा WebP फोटो निवडा.','Choose a JPG, PNG or WebP photo.'));if(file.size>12*1024*1024)throw Error(t('१२ MB पेक्षा लहान फोटो निवडा.','Choose an image smaller than 12 MB.'));return new Promise((resolve,reject)=>{const reader=new FileReader();reader.onerror=()=>reject(Error(t('फोटो उघडता आला नाही.','The image could not be opened.')));reader.onload=()=>{const image=new Image();image.onerror=()=>reject(Error(t('हा फोटो वाचता आला नाही. दुसरा फोटो वापरा.','This image could not be read. Try another one.')));image.onload=()=>{const canvas=document.createElement('canvas'),scale=Math.min(1,640/Math.max(image.width,image.height));canvas.width=Math.max(1,Math.round(image.width*scale));canvas.height=Math.max(1,Math.round(image.height*scale));canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height);resolve(canvas.toDataURL('image/jpeg',.75));};image.src=reader.result;};reader.readAsDataURL(file);});}
 document.addEventListener('click',event=>{const el=event.target.closest('[data-action]');if(!el)return;const action=el.dataset.action,id=el.dataset.id;
  if(action==='schemes'){window.openSchemes();return}
  if(action==='scheme-link'){if(['insurance','dbt'].includes(id)||schemes.some(row=>row[0]===id))native('schemeLink',id);return}
  if(action==='scheme-toggle'){let enabled=false;try{enabled=JSON.parse(native('schemeStatus'))?.enabled}catch{}native('schemeToggle',enabled?'no':'yes');return}
  if(action==='scheme-settings'){native('schemeSettings');return}
  if(action==='scheme-refresh'){el.disabled=true;el.textContent=t('तपासत आहे…','Checking…');native('schemeCheck','force');return}
  if(action==='land-records'){openRecords();return}
  if(action==='land-portal'){
    if(id!=='view'&&id!=='signed')return;
    $('#land-error').textContent=native('landPortal',id)==='ok'?'':t('ब्राउझर उघडता आला नाही. वरचा पत्ता ब्राउझरमध्ये उघडा.','Could not open browser. Use the address shown above.');
    return;
  }
  if(action.startsWith('go-')){navigate(action.slice(3));return;}
  if(action==='profile'){modal(t('माझी माहिती','My details'),'',profile());return}if(action==='quote'){modal(t('बाजारभाव','Market quote'),'','<form class="farm-form" id="quote">'+field(t('बाजार','Market'),'market','','text','required maxlength="60"')+field(t('दर (₹ / क्विंटल)','Rate per quintal'),'rate','','number','required min="0.01" step="0.01"')+field(t('अंतर (km)','Distance (km)'),'distance','','number','required min="0" step="0.01"')+actions(t('सेव्ह करा','Save'))+'</form>');return}
  if(action==='remove-quote'){markets.splice(Number(id),1);state.quotes=markets;persist();render();return}
  if(action==='menu'){ui.menu=!ui.menu;render();return;}
  if(action==='language'){
    const form=$('#profile'),draft=form&&form.elements?new FormData(form):null;
    voiceReply=false;proposal=null;waiting=null;lang=lang==='mr'?'en':'mr';
    native('language',lang);persist();ui.messages=[];render();
    if(draft&&$('#profile'))for(const [key,value] of draft.entries()){const input=$('#profile').elements.namedItem(key);if(input)input.value=value}
    return;
  }
  if(action==='close-modal'){closeModal();return;}
  if(action==='add-plot'){showPlot();return;}
  if(action==='edit-plot'){showPlot(id);return;}
  if(action==='select-plot'){ui.plot=id;render();return;}
  if(action==='toggle-task'){const task=state.tasks.find(x=>x.id===id);if(!task)return;change(()=>{task.done=!task.done;log((task.done?'काम पूर्ण: ':'काम पुन्हा बाकी: ')+taskTitle(task),(task.done?'Completed activity: ':'Reopened activity: ')+taskTitle(task),task.plotId);},task.done?t('काम पुन्हा बाकी म्हणून नोंदवलं.','Activity reopened.'):t('काम पूर्ण झाल्याची नोंद झाली.','Activity marked complete.'));return;}
  if(action==='scenario'){ui.scenario=id;render();return;}
  if(action==='apply-plan'){const plan=currentPlan();const ready=plan.filter(x=>x.plannedTime);change(()=>{ready.forEach(p=>{const task=state.tasks.find(x=>x.id===p.id);if(task.time!==p.plannedTime)log('कामाची वेळ '+task.time+' वरून '+p.plannedTime+' केली.','Activity moved from '+task.time+' to '+p.plannedTime+'.',task.plotId);task.time=p.plannedTime;delete task.reviewFlag;});plan.filter(x=>!x.plannedTime).forEach(p=>{const task=state.tasks.find(x=>x.id===p.id);task.reviewFlag=p.reason;});},t('वेळापत्रक मान्य केलं. तपासणीची कामं तशीच ठेवली आहेत.','Schedule accepted. Activities needing review were left unchanged.'));return;}
  if(action==='add-expense'){showExpense();return;}
  if(action==='upload-bill'){$('#bill-file').click();return;}
  if(action==='add-sale'){showSale();return;}
  if(action==='export'){exportExpenses();return;}
  if(action==='guide'){showGuide();return;}
  if(action==='guide-go'){closeModal();navigate(id);return;}
  if(action==='about'){showAbout();return;}
  if(action==='notifications'){showNotifications();return;}

 if(action==='connect'){
   if(session){session='';waiting=null;mode='local';post(t('सर्व्हर जोडणी बंद केली.','Disconnected.'));return}
   modal(t('Python सर्व्हर जोडा','Connect Python server'),'USB · adb reverse tcp:8765 tcp:8765',
    '<form id="pair"><p>'+t('तुमच्या संगणकावरील server.py चालवा. जोडणीनंतर प्रश्नाचा मजकूर संगणकावर पाठवला जाईल. फोटो आणि नोंदवही फोनवर राहतील.','Run server.py on your computer. While paired, question text goes to that computer. Photos and ledger stay on your phone.')+'</p>'+
    field(t('सत्राचा कोड','Session code'),'token','','password','autocomplete="off" pattern="[A-Za-z0-9_\\-]{8,100}" required')+actions(t('जोडणी तपासा','Test connection'))+'</form>');return
 }
 if(action==='approve-agent'||action==='cancel-agent'){decide(action==='approve-agent');return}
  if(action==='ask'){sendQuestion(el.dataset.question);return;}
  if(action==='mitra-menu'){openMitra();return}
  if(action==='mitra-train'){startTraining();return}
  if(['mitra-off','mitra-system','mitra-personal','mitra-forget'].includes(action)){closeModal();native('wake',action.slice(6));return}
  if(action==='mitra-settings'){native('schemeSettings');return}
  if(action==='mitra-input'||action==='mitra-output'){
    closeModal();const result=native('voiceData',action.slice(6));
    if(result!=='ok')toast(t('या फोनवर डाउनलोड उपलब्ध नाही. माइक किंवा टायपिंग वापरा.','Download unavailable. Use the mic or keyboard.'));
    else if(action==='mitra-input')toast(t('फोनला पॅकची विनंती पाठवली. डाउनलोड झाल्यावर पुन्हा प्रयत्न करा.','Requested the pack. Retry after it is installed.'));
    return;
  }
  if(action==='mitra-chat'||action==='mitra-now'){closeModal();navigate('assistant');if(action==='mitra-now'){ui.view='assistant';native('voice',lang)}return}
  if(action==='voice'||action==='dictate'){native('voice',lang);return}
 if(action==='tools'||action==='scan-bill'||action==='live-price'){native('tools',action==='scan-bill'?'scan':action==='live-price'?'market':'');return}
 if(action==='newdaily'){daily();return}
 if(action==='editdaily'){daily(state.tasks.find(x=>x.id===id));return}
 if(action==='enable'){sync();native('enable',native('status')==='true'?'no':'yes');window.farmStatus();return}
 if(action==='findtown'){const q=$('#town').value.trim();if(q)weather(q);else $('#town').focus();return}
 if(action==='refreshweather'){weather();return}
 if(action==='town'){place=choices[Number(id)];localStorage.setItem('place',JSON.stringify(place));weather();return}
 });
 document.addEventListener('change',async e=>{if(e.target.id==='expense-filter'){ui.expensePlot=e.target.value;render();return;}if(e.target.id==='bill-file'){const file=e.target.files?.[0];if(!file)return;const id=e.target.id;try{const image=await imageData(file);if(id==='bill-file')showExpense(false,image);}catch(error){toast(error.message);}e.target.value='';}});
 document.addEventListener('input',e=>{if(e.target.id==='scheme-search'){$('#scheme-items').innerHTML=schemeRows(e.target.value);return}if(['market-q','market-freight','market-commission'].includes(e.target.id)){ui.q=$('#market-q').value;ui.freight=$('#market-freight').value;ui.commission=$('#market-commission').value;$('#market-results').innerHTML=marketResults();}});
 document.addEventListener('keydown',e=>{const el=e.target.closest('[data-plot]');if(el&&(e.key==='Enter'||e.key===' ')){e.preventDefault();el.click();}});
 document.addEventListener('submit',e=>{const form=e.target;if(!['quote','profile','pair','daily','plot-form','expense-form','observation-form','followup-form','sale-form','chat-form'].includes(form.id))return;e.preventDefault();const f=new FormData(form),get=k=>String(f.get(k)||'').trim(),error=msg=>{const el=$('#form-error');if(el)el.textContent=msg;};
  if(form.id==='pair'){session=get('token');closeModal();waiting={id:++serial,q:'__pair__'};render();const id=serial;native('agent',JSON.stringify({id,question:'tasks',token:session}));setTimeout(()=>window.agentResult(id,''),8000);return}
 if(form.id==='daily'){
    const id=form.dataset.id||uid('t'),old=state.tasks.find(x=>x.id===id);
    if(!get('title')||!get('time'))return error(t('काम आणि वेळ भरा','Enter task and time'));
    change(()=>{
      state.tasks=state.tasks.filter(x=>x.id!==id);
      if(!get('remove'))state.tasks.push({id,title:get('title'),kind:get('res')==='pump'?'irrigation':'custom',plotId:get('plot'),time:get('time'),duration:Number(get('duration')),resource:get('res'),date:TODAY,daily:true,done:old?.done||false,priority:4});
    },t('यादी बदलली','List updated'));closeModal();return;
  }
  if(form.id==='chat-form'){sendQuestion(get('question'));return;}
  if(form.id==='quote'){
   const name=get('market'),price=Number(get('rate')),distance=Number(get('distance'));
   if(!name||!Number.isFinite(price)||price<=0||!Number.isFinite(distance)||distance<0)return error(t('कृपया भरलेली माहिती तपासा.','Check your entries.'));
   markets.push({mr:name,en:name,price,distance});state.quotes=markets;persist();closeModal();render();return;
  }
  if(form.id==='profile'){
    const total=areaValue(get('total')),farmer=get('farmer'),village=get('village');
    if(!total||!farmer||!village)return error(t('नाव, गाव आणि योग्य क्षेत्र (० पेक्षा जास्त, दोन दशांशांपर्यंत) भरा.','Enter name, village and positive acres with up to two decimals.'));
    if(Math.round(total*100)<used())return error(t('नोंदवलेल्या प्लॉटपेक्षा जमीन कमी आहे.','Total area is smaller than saved plots.'));
    const previous=state.profile;
    state.profile={farmer,village,total,water:get('water')};
    if(!persist()){state.profile=previous;return error(t('जागा अपुरी आहे.','Storage unavailable.'))}
    closeModal();ui.messages=[];render();navigate('dashboard');
    if(!state.plots.length||orphaned().length)showPlot(state.plots[0]?.id||'');
    return;
  }
  if(form.id==='plot-form'){
    const area=areaValue(get('area')),id=form.dataset.id,name=get('name'),sown=get('sown');
    if(!area||!name||!get('location')||!get('crop')||!sown||sown>TODAY||!get('stage'))return error(t('प्लॉटची संपूर्ण माहिती भरा.','Fill in all plot details.'));
    if(Math.round(area*100)+used(id)>Math.round(state.profile.total*100))return error(t('प्लॉटची बेरीज एकूण जमिनीपेक्षा जास्त आहे.','Plots exceed your total land.'));
    const data={name,nameEn:name,crop:get('crop'),area,sown,stage:C.number(get('stage')),location:get('location')};
    const previous=JSON.stringify(state),pending=orphaned();
    if(pending.length&&!get('transfer'))return error(t('जुन्या नोंदी जोडण्याची पुष्टी करा.','Confirm the link for earlier records.'));
    if(id)Object.assign(plot(id),data);else state.plots.push({...data,id:uid('p')});
    const pid=id||state.plots[state.plots.length-1].id;
    pending.forEach(x=>x.plotId=pid);
    if(!persist()){state=JSON.parse(previous);return error(t('सेव्ह करता आले नाही.','Could not save.'))}
    ui.plot=pid;ui.messages=[];closeModal();render();navigate('farm');return;
  }
  if(form.id==='expense-form'){const amount=C.number(get('amount'));if(!Number.isFinite(amount)||amount<=0||amount>100000000||!get('note')||!get('date'))return error(t('योग्य रक्कम, तारीख आणि तपशील भरा.','Enter a valid amount, date and description.'));if(form.dataset.sample==='true'&&!f.get('confirm'))return error(t('तपशील तपासून पुष्टीची चौकट निवडा.','Check the details and select the confirmation box.'));const image=ui.billImage;change(()=>{state.expenses.push({id:uid('e'),plotId:get('plotId'),amount,date:get('date'),category:get('category'),note:get('note'),image});log(money(amount)+' खर्च जोडला.','Added an expense of '+money(amount)+'.',get('plotId'));},t('खर्च पिकाच्या हिशोबात जोडला.','Expense added to the crop ledger.'));closeModal();navigate('expenses');return;}
  if(form.id==='sale-form'){const quantity=C.number(get('quantity')),price=C.number(get('price')),fees=C.number(get('fees'));if(!Number.isFinite(quantity)||quantity<=0||quantity>100000||!Number.isFinite(price)||price<=0||price>1000000||!Number.isFinite(fees)||fees<0||fees>100000000||!get('date'))return error(t('प्रमाण, दर, खर्च आणि तारीख योग्य भरा.','Enter valid quantity, price, costs and date.'));change(()=>{const id=uid('s'),pid=get('plotId');state.sales.push({id,plotId:pid,quantity,price,date:get('date')});if(fees)state.expenses.push({id:uid('e'),saleId:id,plotId:pid,category:'selling',note:t('वाहतूक व विक्री कमिशन','Transport & selling commission'),amount:fees,date:get('date')});log('विक्रीची नोंद जोडली: '+money(quantity*price),'Recorded sale revenue: '+money(quantity*price),pid);},t('विक्री आणि संबंधित खर्च सेव्ह झाले.','Sale and associated costs saved.'));closeModal();navigate('market');}
 });
 window.addEventListener('hashchange',()=>{ui.menu=false;render();window.scrollTo({top:0,behavior:'instant'});});
 $('#modal').addEventListener('cancel',e=>{e.preventDefault();closeModal()});
 $('#modal').addEventListener('click',e=>{if(e.target===$('#modal')){const r=e.target.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeModal();}});
 ui.plot=state.plots[0]?.id||'';
 roll();render();persist();weather();
 setInterval(roll,60000);
 setInterval(()=>{if(!document.hidden&&place&&!$('#town')?.value)weather()},1800000);
})();
