package com.krishisaathi.app

import android.content.Intent
import android.os.*
import android.speech.*
import android.speech.tts.TextToSpeech
import android.speech.tts.UtteranceProgressListener
import java.util.Locale

internal val mitraWake=Regex("""^\s*(?:(?:ए|हे|ऐ|अरे|hey|e|ae)[,\s]+)?(?:मित्रा|मित्र|मित्रां|mitraa?|mitr)(?=[\s,।.!?]|$)[\s,।.!?]*""",RegexOption.IGNORE_CASE)

class Mitra(private val host:FarmHome, private val signal:(String,String)->Unit) {
    private val handler=Handler(Looper.getMainLooper())
    private val prefs=host.getSharedPreferences("mitra",0)
    private var recognizer:SpeechRecognizer?=null
    private var active=false
    private var greeting=false
    private var follow=false
    private var fails=0
    private var version=0
    private var speech:TextToSpeech?=null
    private var ready=false
    private var closed=false
    private var busy=false
    private var spokenId=""
    val enabled get()=prefs.getBoolean("wake",false)
    fun available()=Build.VERSION.SDK_INT>=31 && SpeechRecognizer.isOnDeviceRecognitionAvailable(host)
    private fun allowed()=host.checkSelfPermission(android.Manifest.permission.RECORD_AUDIO)==android.content.pm.PackageManager.PERMISSION_GRANTED
    private fun status(s:String){signal(s,"")}
    fun enable(value:Boolean){
        prefs.edit().putBoolean("wake",value).apply()
        fails=0
        reset()
        if(value) start() else status("off")
    }
    fun resume(){
        active=true
        if(speech==null){
            speech=TextToSpeech(host){code->Handler(Looper.getMainLooper()).post{
                if(!closed)ready=code==TextToSpeech.SUCCESS
            }}
            speech?.setOnUtteranceProgressListener(object:UtteranceProgressListener(){
                override fun onStart(id:String){}
                override fun onDone(id:String){complete(id,false)}
                @Deprecated("Android callback")
                override fun onError(id:String){complete(id,true)}
            })
        }
        if(!busy && recognizer==null)start()
    }
    private fun complete(id:String,error:Boolean){handler.post{
        if(id==spokenId && active && !closed){
            if(error)status("silent")
            finish()
        }
    }}
    private fun stopMic(){
        version++
        handler.removeCallbacksAndMessages(null)
        recognizer?.cancel()
        recognizer?.destroy()
        recognizer=null
    }
    private fun reset(){
        stopMic()
        spokenId=""
        speech?.stop()
        busy=false
        greeting=false
        follow=false
    }
    fun pause(){active=false;reset()}
    fun close(){closed=true;pause();speech?.shutdown();speech=null}
    fun finish(){
        stopMic()
        busy=false
        follow=greeting && enabled
        greeting=false
        spokenId=""
        status(if(follow)"awake" else if(enabled)"standby" else "off")
        handler.postDelayed({start()},if(follow)120L else 550L)
    }
    fun say(text:String,language:String,greet:Boolean=false){
        if(!active)return
        reset()
        busy=true
        greeting=greet
        val engine=speech
        val locale=Locale.forLanguageTag(if(language=="mr")"mr-IN" else "en-IN")
        if(!ready || engine==null || runCatching{engine.setLanguage(locale)}.getOrDefault(-1)<0){
            status("silent");finish();return
        }
        spokenId="reply-"+version
        status(if(greet)"greeting" else "speaking")
        if(engine.speak(text.take(1500),TextToSpeech.QUEUE_FLUSH,null,spokenId)==TextToSpeech.ERROR){
            status("silent");finish()
        }else handler.postDelayed({if(busy){engine.stop();finish()}},if(greet)4500L else 120000L)
    }
    private fun start(){
        if(!active || busy || !enabled || recognizer!=null || closed)return
        if(!allowed() || Build.VERSION.SDK_INT<31 || !available()){disable();return}
        val rec=runCatching{SpeechRecognizer.createOnDeviceSpeechRecognizer(host)}.getOrNull()
        if(rec==null){disable();return}
        recognizer=rec
        val run=++version
        var heard=false
        fun retry(error:Int){
            if(run!=version)return
            stopMic()
            follow=false
            if(error==SpeechRecognizer.ERROR_NO_MATCH || error==SpeechRecognizer.ERROR_SPEECH_TIMEOUT) fails=0
            else if(error==SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS || error==12 || error==13 || ++fails>=3){disable();return}
            status("standby")
            handler.postDelayed({start()},if(fails==0)350L else 1800L)
        }
        fun process(data:Bundle?,last:Boolean){
            if(run!=version)return
            val raw=data?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)?.firstOrNull()?.trim().orEmpty()
            val called=mitraWake.containsMatchIn(raw)
            if(called && !heard){heard=true;status("awake")}
            if(!last)return
            val question=mitraWake.replaceFirst(raw,"").trim()
            val accept=follow || called || heard
            stopMic()
            fails=0
            if(accept && question.isNotBlank()){
                follow=false
                busy=true
                signal("question",question.take(400))
                handler.postDelayed({if(busy)finish()},12000)
            } else if(called || heard){
                say("हो, सांगा.","mr",true)
            } else {
                follow=false
                status(if(follow)"awake" else "standby")
                handler.postDelayed({start()},180)
            }
        }
        rec.setRecognitionListener(object:RecognitionListener {
            override fun onReadyForSpeech(params:Bundle?){if(run==version)status(if(follow)"awake" else "listening")}
            override fun onBeginningOfSpeech(){}
            override fun onRmsChanged(rmsdB:Float){}
            override fun onBufferReceived(buffer:ByteArray?){}
            override fun onEndOfSpeech(){}
            override fun onError(error:Int){retry(error)}
            override fun onResults(results:Bundle?){process(results,true)}
            override fun onPartialResults(results:Bundle?){process(results,false)}
            override fun onEvent(eventType:Int,params:Bundle?){}
        })
        try{
            rec.startListening(Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).apply{
                putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL,RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
                putExtra(RecognizerIntent.EXTRA_LANGUAGE,"mr-IN")
                putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS,true)
                putExtra(RecognizerIntent.EXTRA_PREFER_OFFLINE,true)
            })
        }catch(_:RuntimeException){disable()}
    }
    private fun disable(){enable(false);status("unsupported")}
}
