package com.krishisaathi.app

import android.annotation.SuppressLint
import android.content.Context
import android.media.AudioFormat
import android.media.AudioRecord
import android.media.MediaRecorder
import android.os.Handler
import android.os.Looper
import java.io.*
import java.util.concurrent.Executors
import kotlin.math.*

internal class LocalWake(context:Context){
    private val main=Handler(Looper.getMainLooper())
    private val executor=Executors.newSingleThreadExecutor()
    private val file=File(context.noBackupFilesDir,"mitra-phrase-v1")
    @Volatile private var generation=0
    fun hasSamples()=file.isFile
    fun stop(){generation++}
    @Synchronized fun erase(){stop();file.delete()}
    fun destroy(){stop();executor.shutdownNow()}
    private fun save(samples:List<List<FloatArray>>,run:Int){
        val tmp=File(file.parentFile,"phrase.tmp")
        DataOutputStream(tmp.outputStream().buffered()).use{out->
            samples.forEach{frames->out.writeInt(frames.size);frames.forEach{v->v.forEach{out.writeFloat(it)}}}
        }
        synchronized(this){if(run==generation)check(tmp.renameTo(file)) else tmp.delete()}
    }
    private fun load()=DataInputStream(file.inputStream().buffered()).use{input->
        List(3){List(input.readInt().also{require(it in 14..105)}){FloatArray(12){input.readFloat()}}}
    }

    // Called only after FarmHome checks RECORD_AUDIO. Never run outside the resumed activity.
    @SuppressLint("MissingPermission")
    fun listen(train:Boolean,event:(String)->Unit){
        val run=++generation
        fun notifyUi(status:String){main.post{if(generation==run)event(status)}}
        executor.execute{
            if(run!=generation)return@execute
            try{
                val saved=if(train)emptyList() else load()
                val recordings=mutableListOf<List<FloatArray>>()
                val mono=AudioFormat.CHANNEL_IN_MONO
                val bits=AudioFormat.ENCODING_PCM_16BIT
                val minSize=AudioRecord.getMinBufferSize(16000,mono,bits)
                require(minSize>0)
                val mic=AudioRecord(MediaRecorder.AudioSource.VOICE_RECOGNITION,16000,mono,bits,max(8192,minSize*2))
                var result="micError"
                try{
                    mic.startRecording()
                    check(mic.recordingState==AudioRecord.RECORDSTATE_RECORDING)
                    val data=ShortArray(WakePattern.frame)
                    var noise=40.0;var quiet=0;var warm=12;var ticks=0;var skip=false
                    val segment=mutableListOf<FloatArray>()
                    notifyUi(if(train)"sample1" else "listening")
                    while(generation==run){
                        var n=0
                        while(n<data.size && run==generation){
                            val count=mic.read(data,n,data.size-n)
                            check(count>0)
                            n+=count
                        }
                        if(generation!=run)break
                        if(train && ++ticks>1500){result="timeout";break}
                        val power=sqrt(data.sumOf{it.toDouble()*it}/data.size)
                        if(warm>0){warm--;noise=noise*0.9+min(power,350.0)*0.1;continue}
                        val loud=power>max(65.0,noise*2.8)
                        if(skip){
                            if(loud)quiet=0 else quiet++
                            if(quiet>=18){skip=false;quiet=0}
                            continue
                        }
                        if(!loud && segment.isEmpty()){noise=0.95*noise+0.05*power;continue}
                        quiet=if(loud)0 else quiet+1
                        segment.add(WakePattern.features(data))
                        if(segment.size>118){segment.clear();skip=true;quiet=0;continue}
                        if(quiet<13)continue
                        val phrase=segment.dropLast(quiet)
                        segment.clear();quiet=0
                        if(phrase.size !in 14..105)continue
                        if(train){
                            if(recordings.isNotEmpty() && recordings.none{WakePattern.distance(it,phrase)<0.39}){
                                notifyUi("again");continue
                            }
                            recordings.add(phrase)
                            if(recordings.size==3){save(recordings,run);result="trained";break}
                            notifyUi("sample"+(recordings.size+1))
                            warm=10
                        }else if(WakePattern.matches(saved,phrase)){result="detected";break}
                    }
                }finally{runCatching{mic.stop()};mic.release()}
                notifyUi(result)
            }catch(_:Exception){notifyUi("micError")}
        }
    }
}
