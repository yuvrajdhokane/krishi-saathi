package com.krishisaathi.app

import android.annotation.SuppressLint
import android.app.*
import android.content.*
import android.content.pm.PackageManager
import android.net.Uri
import android.os.*
import android.speech.RecognizerIntent
import android.webkit.*
import android.widget.Toast
import androidx.activity.ComponentActivity
import androidx.activity.OnBackPressedCallback
import androidx.activity.result.contract.ActivityResultContracts
import androidx.lifecycle.lifecycleScope
import kotlinx.coroutines.*
import org.json.*
import java.util.Calendar
import java.text.SimpleDateFormat
import java.util.Locale

private const val origin = "https://appassets.androidplatform.net"
private const val channel = "farm_daily"
private fun Context.settings() = getSharedPreferences("daily_reminders", Context.MODE_PRIVATE)
private fun Context.allowed() = (Build.VERSION.SDK_INT < 33 ||
    checkSelfPermission(android.Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED) &&
    getSystemService(NotificationManager::class.java).areNotificationsEnabled()

class FarmAlarm : BroadcastReceiver() {
    companion object {
        fun schedule(c:Context, fire:Boolean=false) {
            val prefs=c.settings()
            val alarms=c.getSystemService(AlarmManager::class.java)
            val nm=c.getSystemService(NotificationManager::class.java)
            val token=PendingIntent.getBroadcast(c,0,Intent(c,FarmAlarm::class.java),PendingIntent.FLAG_IMMUTABLE)
            alarms.cancel(token)
            if(!prefs.getBoolean("enabled",false) || !c.allowed()) return
            if(Build.VERSION.SDK_INT>=26) nm.createNotificationChannel(NotificationChannel(channel,"शेतीची कामे • Farm tasks",NotificationManager.IMPORTANCE_DEFAULT))
            val now=System.currentTimeMillis()
            val today=SimpleDateFormat("yyyy-MM-dd",Locale.US).format(java.util.Date(now))
            val list=JSONArray(prefs.getString("tasks","[]"))
            var next=Long.MAX_VALUE
            for(i in 0 until list.length()) {
                val row=list.getJSONObject(i)
                if(!row.optBoolean("daily") && row.optString("date")!=today) continue
                val key="sent_"+row.getString("id")
                val at=Calendar.getInstance().apply {
                    set(Calendar.HOUR_OF_DAY,row.getInt("minute")/60)
                    set(Calendar.MINUTE,row.getInt("minute")%60)
                    set(Calendar.SECOND,0)
                    set(Calendar.MILLISECOND,0)
                }
                val due=at.timeInMillis
                if(row.optString("done")!=today && prefs.getString(key,"")!=today) {
                    if(due>now) next=minOf(next,due)
                    else if(fire && now-due<3600000L) {
                        val open=PendingIntent.getActivity(c,0,Intent(c,FarmHome::class.java).addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_SINGLE_TOP),PendingIntent.FLAG_IMMUTABLE)
                        val b=if(Build.VERSION.SDK_INT>=26) Notification.Builder(c,channel) else Notification.Builder(c)
                        val n=b.setSmallIcon(android.R.drawable.ic_lock_idle_alarm).setContentTitle("Krishi Saathi • "+row.getString("time"))
                            .setContentText(row.getString("title")).setContentIntent(open).setAutoCancel(true).build()
                        try { nm.notify(key.hashCode(),n); prefs.edit().putString(key,today).apply() } catch(_:SecurityException) {}
                    }
                }
                at.add(Calendar.DAY_OF_YEAR,1)
                if(row.optBoolean("daily")) next=minOf(next,at.timeInMillis)
            }
            if(next<Long.MAX_VALUE) alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,next,token)
        }
    }
    override fun onReceive(context:Context,intent:Intent) {
        schedule(context,intent.action==null || intent.action==Intent.ACTION_BOOT_COMPLETED)
    }
}

class FarmHome : ComponentActivity() {
    private lateinit var web:WebView
    private var fileCallback:ValueCallback<Array<Uri>>?=null
    private var csv=""
    private fun js(code:String) { if(!isDestroyed) web.evaluateJavascript(code,null) }
    private fun lang(mr:String,en:String)=if(mitra.lang=="mr")mr else en
    private fun note(msg:String) = Toast.makeText(this,msg,Toast.LENGTH_LONG).show()
    private val photo=registerForActivityResult(ActivityResultContracts.GetContent()) { uri ->
        val valid=uri?.takeIf { it.scheme=="content" && contentResolver.getType(it) in listOf("image/jpeg","image/png","image/webp") }
        fileCallback?.onReceiveValue(valid?.let { arrayOf(it) })
        fileCallback=null
    }
    private val save=registerForActivityResult(ActivityResultContracts.CreateDocument("text/csv")) { uri ->
        val text=csv
        if(uri!=null && text.isNotEmpty()) lifecycleScope.launch {
            val ok=withContext(Dispatchers.IO) { runCatching { requireNotNull(contentResolver.openOutputStream(uri)).bufferedWriter().use { it.write(text) } }.isSuccess }
            note(if(ok) lang("CSV जतन केली","CSV saved") else lang("CSV जतन झाली नाही","CSV save failed"))
        }
    }
    private val mitra by lazy { Mitra(this) { state, words ->
        js("window.mitraEvent?.("+JSONObject.quote(state)+","+JSONObject.quote(words)+")")
    }}
    private var requested="off"
    private val mic=registerForActivityResult(ActivityResultContracts.RequestPermission()) { granted ->
        if(granted)mitra.choose(requested) else {
            mitra.choose("off")
            js("window.mitraEvent?.('denied','')")
        }
    }
    private var voiceResult:String?=null
    private val voice=registerForActivityResult(ActivityResultContracts.StartActivityForResult()) {
        voiceResult=it.data?.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS)?.firstOrNull().orEmpty()
        deliverVoice()
    }
    private fun deliverVoice(){
        if(!lifecycle.currentState.isAtLeast(androidx.lifecycle.Lifecycle.State.RESUMED))return
        val words=voiceResult?:return
        voiceResult=null
        if(words.isBlank()){
            mitra.finish()
            js("window.mitraEvent?.('noSpeech','')")
        }else { mitra.finish();js("window.farmVoice?.("+JSONObject.quote(words)+")") }
    }
    private fun dictate(language:String){
        mitra.yieldMic()
        val request=Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).apply {
            putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL,RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
            putExtra(RecognizerIntent.EXTRA_LANGUAGE,if(language=="mr") "mr-IN" else "en-IN")
            putExtra(RecognizerIntent.EXTRA_PROMPT,if(language=="mr")"तुमचा प्रश्न सांगा" else "Ask your question")
        }
        runCatching{voice.launch(request)}.onFailure{
            mitra.finish()
            js("window.mitraEvent?.('noService','')")
        }
    }
    private val permission=registerForActivityResult(ActivityResultContracts.RequestPermission()) {
        settings().edit().putBoolean("enabled",it).apply()
        FarmAlarm.schedule(this)
        js("window.farmStatus?.()")
        if(!it) note(lang("सेटिंगमध्ये सूचना सुरू करा.","Allow notifications in Settings"))
    }
    private var updatingSchemes=false
    private var pageLoaded=false
    private var openNotices=false
    private fun showNotices(){
        if(pageLoaded && openNotices){
            openNotices=false
            js("window.openSchemes?.()")
        }
    }
    override fun onNewIntent(intent:Intent){
        super.onNewIntent(intent)
        if(intent.action==SchemeAlerts.action){openNotices=true;showNotices()}
    }
    private fun checkSchemes(force:Boolean){
        if(updatingSchemes)return
        updatingSchemes=true
        val context=applicationContext
        lifecycleScope.launch {
            try{
                withContext(Dispatchers.IO){SchemeAlerts.refresh(context,force)}
            }finally{
                updatingSchemes=false
                js("window.schemeUpdated?.()")
            }
        }
    }
    private fun setSchemes(value:Boolean){
        SchemeAlerts.configure(this,value)
        if(value)checkSchemes(false)
        js("window.schemeUpdated?.()")
    }
    private val schemePermission=registerForActivityResult(ActivityResultContracts.RequestPermission()){
        setSchemes(it)
        if(!it)note(lang("योजनांच्या सूचनांसाठी फोनची परवानगी द्या.","Allow notifications for scheme alerts."))
    }
    private fun command(name:String,data:String):String {
        when(name) {
            "agent" -> {
                val payload=JSONObject(data)
                val requestId=payload.getInt("id")
                val token=payload.getString("token")
                require(token.matches(Regex("[A-Za-z0-9_-]{8,100}")))
                val body=JSONObject().put("question",payload.getString("question").take(400)).toString()
                lifecycleScope.launch {
                    val intentName=withContext(Dispatchers.IO) {
                        runCatching {
                            val c=java.net.URL("http://127.0.0.1:8765/v1/ask").openConnection() as java.net.HttpURLConnection
                            try {
                                c.instanceFollowRedirects=false
                                c.requestMethod="POST"
                                c.connectTimeout=2500
                                c.readTimeout=3500
                                c.setRequestProperty("Authorization","Bearer "+token)
                                c.setRequestProperty("Content-Type","application/json")
                                c.doOutput=true
                                c.outputStream.use { it.write(body.toByteArray()) }
                                check(c.responseCode==200)
                                val buf=ByteArray(1024)
                                val count=c.inputStream.use { stream ->
                                    var size=0
                                    while(size<buf.size){
                                        val got=stream.read(buf,size,buf.size-size)
                                        if(got<0) break
                                        size+=got
                                    }
                                    size
                                }
                                JSONObject(String(buf,0,count,Charsets.UTF_8)).getString("intent").also {
                                    require(it.matches(Regex("[a-z]{1,20}")))
                                }
                            } finally {c.disconnect()}
                        }.getOrDefault("")
                    }
                    js("window.agentResult?.("+requestId+","+JSONObject.quote(intentName)+")")
                }
            }
            "wakeStatus" -> return mitra.enabled.toString()
            "language" -> mitra.setLanguage(data)
            "wakeMode" -> return mitra.voiceMode()
            "localAvailable" -> return mitra.available().toString()
            "wake" -> {
                requested=when(data){"train","personal","system","forget"->data;else->"off"}
                if(requested=="off" || requested=="forget" || checkSelfPermission(android.Manifest.permission.RECORD_AUDIO)==PackageManager.PERMISSION_GRANTED)
                    mitra.choose(requested)
                else mic.launch(android.Manifest.permission.RECORD_AUDIO)
            }
            "voiceData" -> {
                if(data=="input")return if(mitra.download())"ok" else "unsupported"
                val install=Intent(android.speech.tts.TextToSpeech.Engine.ACTION_INSTALL_TTS_DATA)
                if(runCatching{startActivity(install)}.isFailure)
                    startActivity(Intent("com.android.settings.TTS_SETTINGS"))
            }
            "speak" -> {val msg=JSONObject(data);mitra.say(msg.getString("text"),msg.getString("lang"))}
            "releaseMic" -> mitra.finish()
            "schemeStatus" -> return SchemeAlerts.snapshot(this)
            "schemeLink" -> {
                val url=SchemeFeed.portals[data]?:return "error"
                startActivity(Intent(Intent.ACTION_VIEW,Uri.parse(url)).addCategory(Intent.CATEGORY_BROWSABLE))
            }
            "schemeSettings" -> startActivity(Intent(android.provider.Settings.ACTION_APPLICATION_DETAILS_SETTINGS,Uri.parse("package:"+packageName)))
            "schemeCheck" -> checkSchemes(data=="force")
            "schemeToggle" -> {
                if(data=="yes" && Build.VERSION.SDK_INT>=33 && checkSelfPermission(android.Manifest.permission.POST_NOTIFICATIONS)!=PackageManager.PERMISSION_GRANTED)
                    schemePermission.launch(android.Manifest.permission.POST_NOTIFICATIONS)
                else setSchemes(data=="yes")
            }
            "landPortal" -> {
                val portal=when(data){
                    "view" -> "https://bhulekh.mahabhumi.gov.in/"
                    "signed" -> "https://digitalsatbara.mahabhumi.gov.in/DSLR/"
                    else -> return "error"
                }
                startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(portal)).addCategory(Intent.CATEGORY_BROWSABLE))
            }
            "tools" -> startActivity(Intent(this,MainActivity::class.java)
                .putExtra("mr",mitra.lang=="mr").putExtra("page",when(data){"scan"->5;"market"->3;else->0}))
            "csv" -> {csv=data;save.launch("KrishiSaathi.csv")}
            "voice" -> dictate(data)
            "status" -> return (allowed() && settings().getBoolean("enabled",false)).toString()
            "enable" -> {
                if(data=="yes" && Build.VERSION.SDK_INT>=33 && !allowed()) permission.launch(android.Manifest.permission.POST_NOTIFICATIONS)
                else {
                    settings().edit().putBoolean("enabled",data=="yes").apply()
                    FarmAlarm.schedule(this)
                    if(data=="yes" && !allowed()) note(lang("सेटिंगमध्ये सूचना सुरू करा.","Allow notifications in Settings"))
                }
            }
            "sync" -> {
                settings().edit().putString("tasks",data).apply()
                FarmAlarm.schedule(this)
            }
        }
        return "ok"
    }
    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState:Bundle?) {
        super.onCreate(savedInstanceState)
        openNotices=intent.action==SchemeAlerts.action
        web=WebView(this)
        setContentView(web)
        web.setOnApplyWindowInsetsListener { v,i ->
            v.setPadding(i.systemWindowInsetLeft,i.systemWindowInsetTop,i.systemWindowInsetRight,i.systemWindowInsetBottom)
            i
        }
        web.settings.apply {
            javaScriptEnabled=true
            domStorageEnabled=true
            allowFileAccess=false
            allowContentAccess=false
        }
        web.webViewClient=object:WebViewClient(){
            override fun onPageFinished(view:WebView,url:String){
                pageLoaded=true
                showNotices()
            }
            override fun shouldOverrideUrlLoading(view:WebView,request:WebResourceRequest)=request.url.toString().substringBefore('#')!="$origin/index.html"
            override fun shouldInterceptRequest(view:WebView,request:WebResourceRequest):WebResourceResponse? {
                val u=request.url
                if(u.scheme=="https" && u.host in setOf("api.open-meteo.com","geocoding-api.open-meteo.com") && !request.isForMainFrame) return null
                val file=u.path?.removePrefix("/") ?: ""
                val mime=when(file){
                    "index.html" -> "text/html"
                    "core.js","app.js" -> "application/javascript"
                    "styles.css" -> "text/css"
                    "mark.svg","farm-scene.svg" -> "image/svg+xml"
                    else -> null
                }
                if(mime==null || u.toString().substringBefore('#')!="$origin/$file") return WebResourceResponse("text/plain","UTF-8",null)
                return WebResourceResponse(mime,"UTF-8",assets.open(file))
            }
        }
        web.webChromeClient=object:WebChromeClient(){
            override fun onJsPrompt(view:WebView,url:String,message:String,defaultValue:String?,result:JsPromptResult):Boolean {
                if(url.substringBefore('#')!="$origin/index.html"){result.cancel();return true}
                result.confirm(runCatching { command(message,defaultValue.orEmpty()) }.getOrElse { note(lang("या फोनवर हा पर्याय उपलब्ध नाही.","Option unavailable on this phone")); "error" })
                return true
            }
            override fun onShowFileChooser(view:WebView,callback:ValueCallback<Array<Uri>>,params:FileChooserParams):Boolean {
                fileCallback?.onReceiveValue(null)
                fileCallback=callback
                photo.launch("image/*")
                return true
            }
        }
        onBackPressedDispatcher.addCallback(this,object:OnBackPressedCallback(true){
            override fun handleOnBackPressed(){
                web.evaluateJavascript("window.farmBack?.()"){ if(it!="true") finish() }
            }
        })
        web.loadUrl("$origin/index.html")
    }
    override fun onResume(){
        super.onResume()
        mitra.resume(voiceResult!=null)
        web.post {deliverVoice()}
        js("window.farmResume?.();window.schemeUpdated?.()")
    }
    override fun onPause(){mitra.pause();super.onPause()}
    override fun onDestroy(){mitra.close();web.destroy();super.onDestroy()}
}
