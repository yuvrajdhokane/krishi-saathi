package com.krishisaathi.app

import kotlin.math.*

// One frame is 20 ms of mono PCM. The phrase template contains features, not PCM.
internal object WakePattern {
    const val frame=320
    private const val bands=22
    private val window=DoubleArray(frame){0.54-0.46*cos(2*PI*it/(frame-1))}
    private val coef=DoubleArray(bands){2*cos(2*PI*200*24.0.pow(it/(bands-1.0))/16000)}
    private val basis=Array(12){k->DoubleArray(bands){cos(PI*(it+0.5)*(k+1)/bands)}}

    fun features(pcm:ShortArray):FloatArray {
        val x=DoubleArray(frame){i->window[i]*(pcm[i]-0.96*(if(i>0)pcm[i-1] else pcm[0]))}
        val spectrum=DoubleArray(bands){j->
            var a=0.0;var b=0.0
            for(v in x){val n=v+coef[j]*a-b;b=a;a=n}
            ln(1+max(0.0,a*a+b*b-coef[j]*a*b))
        }
        val vec=FloatArray(12){k->spectrum.indices.sumOf{basis[k][it]*spectrum[it]}.toFloat()}
        val norm=sqrt(vec.sumOf{(it*it).toDouble()}).coerceAtLeast(0.001)
        for(i in vec.indices)vec[i]=(vec[i]/norm).toFloat()
        return vec
    }

    // Time-aligned distance with a band to discourage matches to unrelated sounds.
    fun distance(a:List<FloatArray>,b:List<FloatArray>):Double{
        if(a.isEmpty()||b.isEmpty()||max(a.size,b.size)>min(a.size,b.size)*1.8)return 1.0
        val inf=1e6
        var prev=DoubleArray(b.size+1){inf};prev[0]=0.0
        for(i in a.indices){
            val next=DoubleArray(b.size+1){inf}
            for(j in b.indices){
                if(abs((i+0.5)/a.size-(j+0.5)/b.size)>0.25)continue
                val dot=a[i].indices.sumOf{(a[i][it]*b[j][it]).toDouble()}
                next[j+1]=max(0.0,1.0-dot)+minOf(prev[j],prev[j+1]+0.06,next[j]+0.06)
            }
            prev=next
        }
        return prev.last()/max(a.size,b.size)
    }
    fun matches(samples:List<List<FloatArray>>,candidate:List<FloatArray>):Boolean{
        if(samples.size!=3||candidate.size !in 14..105)return false
        val typical=listOf(distance(samples[0],samples[1]),distance(samples[1],samples[2]),distance(samples[2],samples[0])).sorted()[1]
        val limit=(typical*1.25+0.035).coerceIn(0.15,0.34)
        return samples.count{distance(it,candidate)<=limit}>=2
    }
}
