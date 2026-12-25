package com.krishisaathi.app

import org.junit.Assert.*
import org.junit.Test

class SchemeFeedTest {
    @Test fun notices(){
        val rows=SchemeFeed.extract("insurance","""<table>
          <tr><th>No</th><th>Title</th></tr>
          <tr><td>1</td><td>New calendar</td><td>पीक विमा योजना</td><td>03/09/2026</td><td>6</td></tr>
          <tr><td>2</td><td>Other</td><td>Misc</td><td>03/09/2026</td></tr></table>""")
        assertEquals(listOf("03/09/2026 · New calendar"),rows)
        assertTrue(SchemeFeed.changes(null,rows).isEmpty())
        assertTrue(SchemeFeed.changes(rows.toSet(),rows).isEmpty())
        assertEquals(listOf("new"),SchemeFeed.changes(rows.toSet(),rows+listOf("new","new")))
    }
    @Test fun menu(){
        val rows=SchemeFeed.extract("dbt","""<a href="/Farmer/SchemeData/SchemeData?str=x">Farm equipment</a>
           <a href="/Farmer/SchemeData/SchemeData?str=y">शेततळे योजना</a>""")
        assertEquals(2,rows.size)
        assertTrue(SchemeFeed.extract("dbt","<html>offline</html>").isEmpty())
        assertEquals(14,SchemeFeed.portals.size)
        assertTrue(SchemeFeed.portals.values.all{it.startsWith("https://")})
    }
}
