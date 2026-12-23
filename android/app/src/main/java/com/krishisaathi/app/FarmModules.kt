package com.krishisaathi.app

import android.content.SharedPreferences
import androidx.compose.foundation.layout.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import org.json.JSONArray
import org.json.JSONObject

@Composable
fun FarmModules(prefs: SharedPreferences) {
    var section by remember { mutableStateOf("Plots") }
    val sections = listOf("Plots","Ledger","Observations","Schedule","Reports")
    var records by remember { mutableStateOf(prefs.getString("records","[]") ?: "[]") }
    fun rows(): List<JSONObject> {
        val a = JSONArray(records)
        return List(a.length()) { a.getJSONObject(it) }
    }
    fun save(items: List<JSONObject>) {
        records = JSONArray(items).toString()
        prefs.edit().putString("records",records).apply()
    }
    var fields by remember(section) { mutableStateOf(List(5) { "" }) }
    var power by remember { mutableStateOf(false) }
    var rain by remember { mutableStateOf(false) }
    var absent by remember { mutableStateOf("") }
    var proposal by remember { mutableStateOf<List<Planned>?>(null) }
    Text("Farm management", style = MaterialTheme.typography.headlineSmall)
    sections.chunked(2).forEach { group ->
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            group.forEach { name -> OutlinedButton(onClick = { section = name; proposal = null }) { Text(name) } }
        }
    }
    val labels = when(section) {
        "Plots" -> listOf("Plot name","Crop","Area (acres)","Sowing date","Stage")
        "Ledger" -> listOf("Description","Amount (INR)","Type: expense or sale","Plot")
        "Observations" -> listOf("Plot","Symptoms / observation","Follow-up")
        "Schedule" -> listOf("Job","Start hour (8–17)","Duration (minutes)","Resource (e.g. pump)","Worker")
        else -> emptyList()
    }
    if(section == "Reports") {
        val all = rows()
        val ledger = all.filter { it.optString("section") == "Ledger" }
        fun total(type: String) = ledger.filter { it.optString("f2").equals(type,true) }.sumOf { it.optString("f1").toDoubleOrNull() ?: 0.0 }
        Text("Farm report — all saved records")
        Text("Plots: " + all.count { it.optString("section") == "Plots" })
        Text("Scheduled jobs: " + all.count { it.optString("section") == "Schedule" })
        Text("Observations: " + all.count { it.optString("section") == "Observations" })
        Text("Expenses: ₹" + total("expense"))
        Text("Sales: ₹" + total("sale"))
        Text("Net: ₹" + (total("sale") - total("expense")))
    } else {
        labels.forEachIndexed { i,label ->
            OutlinedTextField(value=fields[i],onValueChange={ v -> fields=fields.mapIndexed { j,s -> if(i==j) v else s } },label={Text(label)},modifier=Modifier.fillMaxWidth())
        }
        val valid = fields[0].isNotBlank() && when(section) {
            "Plots" -> fields[1].isNotBlank() && (fields[2].toDoubleOrNull()?.let { it.isFinite() && it > 0 } == true)
            "Ledger" -> (fields[1].toDoubleOrNull()?.let { it.isFinite() && it > 0 } == true) && fields[2].lowercase() in listOf("expense","sale")
            "Schedule" -> (fields[1].toIntOrNull() ?: -1) in 8..17 && (fields[2].toIntOrNull() ?: -1) in 1..600 && (fields[1].toIntOrNull() ?: 18)*60+(fields[2].toIntOrNull() ?: 0)<=1080
            else -> fields[1].isNotBlank()
        }
        Button(enabled=valid,onClick={
            val record=JSONObject().put("id",java.util.UUID.randomUUID().toString()).put("section",section)
            fields.forEachIndexed { i,s -> record.put("f"+i,s.trim()) }
            if(section=="Schedule") record.put("minute",fields[1].toInt()*60)
            save(rows()+record); fields=List(5){""}; proposal=null
        }) { Text("Save record") }
        rows().filter { it.optString("section")==section }.forEach { record ->
            Card(Modifier.fillMaxWidth()) {
                Column(Modifier.padding(12.dp)) {
                    labels.forEachIndexed { i,label -> Text(label+": "+record.optString("f"+i)) }
                    if(section=="Schedule") Text("Planned minute: "+record.optInt("minute"))
                    TextButton(onClick={save(rows().filter { it.optString("id")!=record.optString("id") });proposal=null}) { Text("Remove") }
                }
            }
        }
    }
    if(section=="Schedule") {
        Row { Checkbox(power,{power=it;proposal=null}); Text("Morning power outage") }
        Row { Checkbox(rain,{rain=it;proposal=null}); Text("Rain: hold pump jobs") }
        OutlinedTextField(absent,{absent=it;proposal=null},label={Text("Unavailable worker")})
        Button(onClick={
            proposal=FarmPlanner.plan(rows().filter { it.optString("section")=="Schedule" }.map {
                Job(it.optString("id"),it.optString("f0"),it.optInt("minute"),it.optString("f2").toInt(),it.optString("f3"),it.optString("f4"))
            },power,rain,absent)
        }) { Text("Preview revised schedule") }
        proposal?.let { planned ->
            planned.forEach { p -> Text(p.job.name+": "+(p.start?.let { "%02d:%02d".format(it/60,it%60) } ?: "Held")) }
            Button(onClick={
                val byId=planned.associateBy { it.job.id }
                save(rows().map { r -> byId[r.optString("id")]?.start?.let { r.put("minute",it) } ?: r })
                proposal=null
            }) { Text("Approve feasible times") }
        }
    }
}
