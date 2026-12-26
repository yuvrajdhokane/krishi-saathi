package com.krishisaathi.app

import kotlin.math.PI
import kotlin.math.sin
import org.junit.Assert.*
import org.junit.Test

class WakePatternTest {
    private fun tone(hz:Int) = WakePattern.features(ShortArray(WakePattern.frame) {
        (9000*sin(2*PI*hz*it/16000)).toInt().toShort()
    })
    private fun phrase(length:Int)=listOf(330,750,1500).flatMap { hz -> List(length){tone(hz)} }

    @Test fun acceptsTimeVariationAndRequiresEnrollment() {
        val samples=listOf(phrase(7),phrase(8),phrase(9))
        assertTrue(WakePattern.matches(samples,phrase(8)))
        assertTrue(WakePattern.matches(samples,phrase(10)))
        assertFalse(WakePattern.matches(samples.take(2),phrase(8)))
        assertFalse(WakePattern.matches(samples,emptyList()))
        assertFalse(WakePattern.matches(samples,List(30){WakePattern.features(ShortArray(320))}))
        assertFalse(WakePattern.matches(samples,List(30){tone(3400)}))
    }

    @Test fun recognizesMarathiAndEnglishCommands() {
        assertEquals("आजची कामं",mitraWake.replaceFirst("हे मित्र आजची कामं",""))
        assertEquals("my expenses",mitraWake.replaceFirst("HEY MITHRA, my expenses",""))
        assertFalse(mitraWake.containsMatchIn("friend of Mitra"))
        assertEquals("23.50"," २३.५० ".decimalInput())
    }
}
