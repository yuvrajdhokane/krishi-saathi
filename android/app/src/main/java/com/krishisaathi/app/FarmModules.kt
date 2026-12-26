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
fun FarmModules(prefs: SharedPreferences, mr:Boolean) {
    fun tr(en:String,local:String)=if(mr)local else en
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
    Text(tr("Farm management","शेती व्यवस्थापन"), style = MaterialTheme.typography.headlineSmall)
    val titles=if(mr) listOf("प्लॉट","हिशोब","निरीक्षणं","नियोजन","अहवाल") else sections
    sections.chunked(2).forEach { group ->
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            group.forEach { name -> OutlinedButton(onClick = { section = name; proposal = null }) { Text(titles[sections.indexOf(name)]) } }
        }
    }
    val labels = if(mr) when(section) {
        "Plots" -> listOf("प्लॉटचे नाव","पीक","क्षेत्रफळ (एकर)","पेरणीची तारीख","टप्पा")
        "Ledger" -> listOf("तपशील","रक्कम (₹)","प्रकार • खर्च किंवा विक्री","प्लॉट")
        "Observations" -> listOf("प्लॉट","लक्षणं / निरीक्षण","पुढील काम")
        "Schedule" -> listOf("काम","सुरुवातीचा तास (८–१७)","कालावधी (मिनिटं)","साधन (उदा. पंप)","कामगार")
        else -> emptyList()
    } else when(section) {
        "Plots" -> listOf("Plot name","Crop","Area (acres)","Sowing date","Stage")
        "Ledger" -> listOf("Description","Amount (INR)","Type: expense or sale","Plot")
        "Observations" -> listOf("Plot","Symptoms / observation","Follow-up")
        "Schedule" -> listOf("Job","Start hour (8–17)","Duration (minutes)","Resource (e.g. pump)","Worker")
        else -> emptyList()
    }
    if(section == "Reports") {
        val all = rows()
        val ledger = all.filter { it.optString("section") == "Ledger" }
        fun total(type: String) = ledger.filter { it.optString("f2").equals(type,true) }.sumOf { it.optString("f1").decimalInput().toDoubleOrNull() ?: 0.0 }
        Text(tr("Farm report — all saved records","शेतीचा अहवाल • सर्व नोंदी"))
        Text(tr("Plots: ","प्लॉट · ") + all.count { it.optString("section") == "Plots" })
        Text(tr("Scheduled jobs: ","ठरलेली कामं · ") + all.count { it.optString("section") == "Schedule" })
        Text(tr("Observations: ","निरीक्षणं · ") + all.count { it.optString("section") == "Observations" })
        Text(tr("Expenses: ₹","खर्च ₹") + total("expense"))
        Text(tr("Sales: ₹","विक्री ₹") + total("sale"))
        Text(tr("Net: ₹","निव्वळ ₹") + (total("sale") - total("expense")))
    } else {
        labels.forEachIndexed { i,label ->
            OutlinedTextField(value=fields[i],onValueChange={ v -> fields=fields.mapIndexed { j,s -> if(i==j) v else s } },label={Text(label)},modifier=Modifier.fillMaxWidth())
        }
        val kind=when(val value=fields[2].trim().lowercase()){
            "खर्च"->"expense"
            "विक्री"->"sale"
            else->value
        }
        val valid = fields[0].isNotBlank() && when(section) {
            "Plots" -> fields[1].isNotBlank() && (fields[2].decimalInput().toDoubleOrNull()?.let { it.isFinite() && it > 0 } == true)
            "Ledger" -> (fields[1].decimalInput().toDoubleOrNull()?.let { it.isFinite() && it > 0 } == true) && kind in listOf("expense","sale")
            "Schedule" -> (fields[1].decimalInput().toIntOrNull() ?: -1) in 8..17 && (fields[2].decimalInput().toIntOrNull() ?: -1) in 1..600 && (fields[1].decimalInput().toIntOrNull() ?: 18)*60+(fields[2].decimalInput().toIntOrNull() ?: 0)<=1080
            else -> fields[1].isNotBlank()
        }
        Button(enabled=valid,onClick={
            val record=JSONObject().put("id",java.util.UUID.randomUUID().toString()).put("section",section)
            fields.forEachIndexed { i,s -> record.put("f"+i,if(section=="Ledger" && i==2)kind else s.trim()) }
            if(section=="Schedule") record.put("minute",fields[1].decimalInput().toInt()*60)
            save(rows()+record); fields=List(5){""}; proposal=null
        }) { Text(tr("Save record","नोंद जतन करा")) }
        rows().filter { it.optString("section")==section }.forEach { record ->
            Card(Modifier.fillMaxWidth()) {
                Column(Modifier.padding(12.dp)) {
                    labels.forEachIndexed { i,label -> Text(label+": "+record.optString("f"+i).let { if(section=="Ledger" && i==2 && mr)when(it){"expense"->"खर्च";"sale"->"विक्री";else->it} else it }) }
                    if(section=="Schedule") Text(tr("Planned minute: ","नियोजित मिनिट · ")+record.optInt("minute"))
                    TextButton(onClick={save(rows().filter { it.optString("id")!=record.optString("id") });proposal=null}) { Text(tr("Remove","काढा")) }
                }
            }
        }
    }
    if(section=="Schedule") {
        Row { Checkbox(power,{power=it;proposal=null}); Text(tr("Morning power outage","सकाळी वीज नाही")) }
        Row { Checkbox(rain,{rain=it;proposal=null}); Text(tr("Rain: hold pump jobs","पाऊस असल्याने पंपाची कामं थांबवा")) }
        OutlinedTextField(absent,{absent=it;proposal=null},label={Text(tr("Unavailable worker","गैरहजर कामगार"))})
        Button(onClick={
            proposal=FarmPlanner.plan(rows().filter { it.optString("section")=="Schedule" }.map {
                Job(it.optString("id"),it.optString("f0"),it.optInt("minute"),it.optString("f2").toInt(),it.optString("f3"),it.optString("f4"))
            },power,rain,absent)
        }) { Text(tr("Preview revised schedule","सुधारित वेळापत्रक पाहा")) }
        proposal?.let { planned ->
            planned.forEach { p -> Text(p.job.name+": "+(p.start?.let { "%02d:%02d".format(it/60,it%60) } ?: tr("Held","थांबवले"))) }
            Button(onClick={
                val byId=planned.associateBy { it.job.id }
                save(rows().map { r -> byId[r.optString("id")]?.start?.let { r.put("minute",it) } ?: r })
                proposal=null
            }) { Text(tr("Approve feasible times","नवीन वेळा मंजूर करा")) }
        }
    }
}
