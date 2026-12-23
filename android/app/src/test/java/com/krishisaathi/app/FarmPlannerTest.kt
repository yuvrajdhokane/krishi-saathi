package com.krishisaathi.app
import org.junit.Assert.*
import org.junit.Test
class FarmPlannerTest {
    private val a=Job("a","Irrigate A",510,60,"pump","Ravi")
    private val b=Job("b","Irrigate B",510,60,"pump","Asha")
    @Test fun pumpConflict() {
        val p=FarmPlanner.plan(listOf(a,b),false,false)
        assertEquals(listOf(510,570),p.map { it.start })
    }
    @Test fun outage() {
        assertEquals(840,FarmPlanner.plan(listOf(a),true,false).single().start)
    }
    @Test fun rainHoldsPump() {
        assertNull(FarmPlanner.plan(listOf(a),false,true).single().start)
    }
    @Test fun workerAbsent() {
        assertNull(FarmPlanner.plan(listOf(a),false,false,"Ravi").single().start)
    }
    @Test fun completedUnchanged() {
        assertEquals(510,FarmPlanner.plan(listOf(a.copy(done=true)),true,true).single().start)
    }
    @Test fun workerConflictAcrossResources() {
        val other=b.copy(worker="Ravi",resource="tractor")
        assertEquals(listOf(510,570),FarmPlanner.plan(listOf(a,other),false,false).map { it.start })
    }
}
