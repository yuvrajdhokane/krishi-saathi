package com.krishisaathi.app

data class Job(val id: String, val name: String, val start: Int, val duration: Int, val resource: String, val worker: String, val priority: Int = 0, val done: Boolean = false)
data class Planned(val job: Job, val start: Int?)
object FarmPlanner {
    // Minutes from midnight. Completed work is never moved.
    fun plan(jobs: List<Job>, powerCut: Boolean, rain: Boolean, absent: String = ""): List<Planned> {
        val reserved = jobs.filter { it.done }.map { Planned(it, it.start) }.toMutableList()
        for (job in jobs.filterNot { it.done }.sortedWith(compareByDescending<Job> { it.priority }.thenBy { it.start })) {
            val pump = job.resource.equals("pump", true)
            val blocked = (rain && pump) || (absent.isNotBlank() && job.worker.equals(absent, true))
            val earliest = maxOf(480, job.start, if (pump && powerCut) 840 else 480)
            val slot = if (blocked || job.duration !in 1..600) null else (earliest..(1080-job.duration)).firstOrNull { t ->
                reserved.none { p ->
                    val s = p.start
                    s != null && ((job.resource.isNotBlank() && job.resource.equals(p.job.resource,true)) || (job.worker.isNotBlank() && job.worker.equals(p.job.worker,true))) && t < s+p.job.duration && s < t+job.duration
                }
            }
            reserved.add(Planned(job,slot))
        }
        return reserved
    }
}
