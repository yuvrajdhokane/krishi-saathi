package com.krishisaathi.app
import org.junit.Assert.*
import org.junit.Test

class MitraTest {
    @Test fun wakePhrase(){
        for(word in listOf("ए मित्र", "मित्रा", "हे मित्रा!", "Hey Mitra", "ए, मित्रा")) {
            assertTrue(word,mitraWake.matches(word))
        }
        assertEquals("माझा खर्च किती",mitraWake.replaceFirst("ए मित्र, माझा खर्च किती",""))
        assertFalse(mitraWake.containsMatchIn("माझा मित्र आज येईल"))
        assertFalse(mitraWake.containsMatchIn("मित्राला सांगा"))
    }
}
