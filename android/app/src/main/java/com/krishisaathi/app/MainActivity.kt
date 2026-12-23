package com.krishisaathi.app

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import org.json.JSONArray

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val prefs = getSharedPreferences("farm", MODE_PRIVATE)
        setContent {
            MaterialTheme(colorScheme = lightColorScheme(primary = Color(0xFF23643C), secondary = Color(0xFF526B35))) {
                var tasks by remember { mutableStateOf(runCatching {
                    val a = JSONArray(prefs.getString("tasks", "[]"))
                    List(a.length()) { i -> a.getJSONObject(i).let { FarmTask(it.getString("name"), it.getBoolean("done")) } }
                }.getOrDefault(emptyList())) }
                var marathi by remember { mutableStateOf(prefs.getBoolean("marathi", false)) }
                var input by remember { mutableStateOf("") }
                fun save(next: List<FarmTask>) {
                    tasks = next
                    val a = JSONArray()
                    next.forEach { a.put(org.json.JSONObject().put("name", it.name).put("done", it.done)) }
                    prefs.edit().putString("tasks", a.toString()).apply()
                }
                fun tr(en: String, mr: String) = if (marathi) mr else en
                Surface(Modifier.fillMaxSize()) {
                    Column(Modifier.fillMaxSize().safeDrawingPadding().verticalScroll(rememberScrollState()).padding(20.dp), verticalArrangement = Arrangement.spacedBy(14.dp)) {
                        Text("Krishi Saathi", style = MaterialTheme.typography.headlineLarge)
                        Text(tr("Your personal farming assistant", "तुमचा वैयक्तिक शेती सहाय्यक"))
                        OutlinedButton(onClick = { marathi = !marathi; prefs.edit().putBoolean("marathi", marathi).apply() }) { Text(tr("मराठी", "English")) }
                        Card(Modifier.fillMaxWidth()) {
                            Column(Modifier.padding(16.dp)) {
                                Text(tr("Farm PA — daily brief", "शेती सहाय्यक — दैनिक अहवाल"), style = MaterialTheme.typography.titleLarge)
                                Text(tr("Pending: ", "प्रलंबित: ") + tasks.count { !it.done })
                                Text(tr("Completed: ", "पूर्ण: ") + tasks.count { it.done })
                                Text(tr("Next task: ", "पुढील काम: ") + (tasks.firstOrNull { !it.done }?.name ?: tr("None", "नाही")))
                            }
                        }
                        Text(tr("Farm tasks", "शेतीची कामे"), style = MaterialTheme.typography.titleLarge)
                        OutlinedTextField(value = input, onValueChange = { input = it }, label = { Text(tr("New task", "नवीन काम")) }, modifier = Modifier.fillMaxWidth())
                        Button(enabled = input.isNotBlank(), onClick = { save(tasks + FarmTask(input.trim())); input = "" }) { Text(tr("Add task", "काम जोडा")) }
                        tasks.forEachIndexed { i, task ->
                            Row(Modifier.fillMaxWidth()) {
                                Checkbox(checked = task.done, onCheckedChange = { checked -> save(tasks.mapIndexed { j, t -> if (i == j) t.copy(done = checked) else t }) })
                                Text(task.name, Modifier.weight(1f).padding(top = 12.dp))
                                TextButton(onClick = { save(tasks.filterIndexed { j, _ -> j != i }) }) { Text(tr("Remove", "काढा")) }
                            }
                        }
                        FarmModules(prefs)
                        WeatherPanel()
                        ScanPanel()
                        MarketPanel()
                        LiveMarketPanel()
                        Text(tr("Disease diagnosis not yet available", "रोग निदान अद्याप उपलब्ध नाही"), style = MaterialTheme.typography.bodySmall)
                    }
                }
            }
        }
    }
}
data class FarmTask(val name: String, val done: Boolean = false)
