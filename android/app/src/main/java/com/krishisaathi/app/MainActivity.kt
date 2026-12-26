package com.krishisaathi.app

import android.os.Bundle
import androidx.activity.compose.BackHandler
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Alignment
import androidx.compose.ui.graphics.*
import androidx.compose.ui.geometry.*
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.sp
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
            MaterialTheme(colorScheme = lightColorScheme(primary = green, secondary = ink, background = paper, surface = Color.White, onSurface = ink, surfaceVariant = Color(0xFFEAF4ED), secondaryContainer = Color(0xFFD5EEDC))) {
                var tasks by remember { mutableStateOf(runCatching {
                    val a = JSONArray(prefs.getString("tasks", "[]"))
                    List(a.length()) { i -> a.getJSONObject(i).let { FarmTask(it.getString("name"), it.getBoolean("done")) } }
                }.getOrDefault(emptyList())) }
                var marathi by rememberSaveable { mutableStateOf(intent.getBooleanExtra("mr",prefs.getBoolean("marathi", true))) }
                var input by remember { mutableStateOf("") }
                fun save(next: List<FarmTask>) {
                    tasks = next
                    val a = JSONArray()
                    next.forEach { a.put(org.json.JSONObject().put("name", it.name).put("done", it.done)) }
                    prefs.edit().putString("tasks", a.toString()).apply()
                }
                fun tr(en: String, mr: String) = if (marathi) mr else en
                val entry=intent.getIntExtra("page",0).coerceIn(0,5)
                var page by rememberSaveable { mutableStateOf(entry) }
                fun back() { if (page==entry) finish() else page=0 }
                BackHandler(page != 0) { back() }
                val labels = listOf(tr("Home","मुख्यपृष्ठ"), tr("Tasks","कामे"), tr("My farm","माझी शेती"), tr("Market","बाजार"), tr("Weather","हवामान"), tr("Scan","स्कॅन"))
                val icons = listOf("🏡","📋","🌱","🛒","🌤️","📷")
                val pending = tasks.count { !it.done }
                Column(Modifier.fillMaxSize().background(paper).safeDrawingPadding()) {
                    Row(Modifier.fillMaxWidth().background(Color.White).padding(horizontal=16.dp, vertical=6.dp), verticalAlignment=Alignment.CenterVertically) {
                        if(page!=0) TextButton({ back() }) { Text("←",fontSize=24.sp) }
                        Text(if(page==0) tr("More tools","इतर साधनं") else labels[page],Modifier.weight(1f),color=ink,fontSize=21.sp,fontWeight=FontWeight.Bold)
                        OutlinedButton(onClick = { marathi = !marathi; prefs.edit().putBoolean("marathi", marathi).apply() }) { Text(tr("मराठी", "English")) }
                    }
                    key(page) {
                        Column(Modifier.weight(1f).fillMaxWidth().verticalScroll(rememberScrollState()).padding(16.dp),verticalArrangement=Arrangement.spacedBy(14.dp)) {
                            if(page==0) {
                                Surface(shape=RoundedCornerShape(24.dp),color=ink) {
                                    Column {
                                        Column(Modifier.padding(20.dp),verticalArrangement=Arrangement.spacedBy(8.dp)) {
                                            Text(tr("FROM SEED TO HARVEST","बियाण्यापासून विक्रीपर्यंत, तुमच्या सोबत"),color=gold,fontWeight=FontWeight.Bold,fontSize=12.sp)
                                            Text(tr("Your farm. Your season.","तुमच्या शेतीचा प्रत्येक दिवस, आता सोपा."),color=Color.White,fontSize=25.sp,lineHeight=33.sp,fontWeight=FontWeight.Bold)
                                            Button({page=1},colors=ButtonDefaults.buttonColors(containerColor=gold,contentColor=ink)) { Text(tr("Plan my day  →","आजची कामे ठरवा  →"),fontWeight=FontWeight.Bold) }
                                        }
                                        Fields()
                                    }
                                }
                                Panel {
                                    Text(tr("Your plan for today","आजची कामे"),style=MaterialTheme.typography.titleLarge,fontWeight=FontWeight.Bold)
                                    Text("$pending "+tr("pending","बाकी")+"   •   "+(tasks.size-pending)+tr(" completed"," पूर्ण"),color=green,fontWeight=FontWeight.Bold)
                                    LinearProgressIndicator(progress=if(tasks.isEmpty()) 0f else 1f-pending.toFloat()/tasks.size,modifier=Modifier.fillMaxWidth(),trackColor=paper)
                                    Text(tasks.firstOrNull{!it.done}?.let { tr("Next · ","पुढे · ")+it.name } ?: if(tasks.isEmpty()) tr("Add your first task","पहिलं काम जोडा") else tr("All done!","सर्व कामे पूर्ण!"))
                                }
                                Text(tr("Farm services","शेती सेवा"),fontSize=20.sp,color=ink,fontWeight=FontWeight.Bold)
                                listOf(listOf(4,5),listOf(2,3)).forEach { pair ->
                                    Row(horizontalArrangement=Arrangement.spacedBy(12.dp)) {
                                        pair.forEach { i ->
                                            Surface(onClick={page=i},modifier=Modifier.weight(1f),shape=RoundedCornerShape(18.dp),color=listOf(Color(0xFFE2F1E2),Color(0xFFFFEBC4),Color(0xFFDEEFF9),Color(0xFFEFE6FB))[i-2]) {
                                                Column(Modifier.padding(16.dp)) {
                                                    Text(icons[i],fontSize=26.sp)
                                                    Text(labels[i]+"  →",color=ink,fontWeight=FontWeight.Bold,fontSize=17.sp)
                                                }
                                            }
                                        }
                                    }
                                }
                            } else Panel {
                                when(page) {
                                    1 -> {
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
                                    }
                                    2 -> FarmModules(prefs,marathi)
                                    3 -> { LiveMarketPanel(marathi); HorizontalDivider(); MarketPanel(marathi) }
                                    4 -> WeatherPanel(marathi)
                                    5 -> ScanPanel(marathi)
                                    else -> Unit
                                }
                            }
                        }
                    }
                    NavigationBar(containerColor=Color.White,tonalElevation=0.dp) {
                        for(i in 0..3) NavigationBarItem(selected=page==i,onClick={page=i},icon={Text(icons[i],fontSize=20.sp)},label={Text(labels[i])})
                    }
                }
            }
        }
    }
}
private val green=Color(0xFF237952)
private val ink=Color(0xFF163C32)
private val gold=Color(0xFFEFC65F)
private val paper=Color(0xFFF5F7F5)

@Composable
private fun Panel(content: @Composable ColumnScope.() -> Unit) {
    Surface(Modifier.fillMaxWidth(),shape=RoundedCornerShape(18.dp),shadowElevation=1.dp,color=Color.White) {
        Column(Modifier.padding(16.dp),verticalArrangement=Arrangement.spacedBy(12.dp),content=content)
    }
}

@Composable
private fun Fields() {
    Canvas(Modifier.fillMaxWidth().height(106.dp)) {
        val w=size.width
        val h=size.height
        drawRect(Brush.verticalGradient(listOf(ink,Color(0xFF70A793))))
        drawCircle(gold,h*.24f,Offset(w*.77f,h*.36f))
        fun hill(c:Long,x:Float,y:Float) {
            drawOval(Color(c),Offset(w*x,h*y),Size(w*1.42f,h*1.6f))
        }
        run {
            hill(0xFF82BA82,-.6f,.39f)
            hill(0xFFB6D775,.19f,.44f)
            hill(0xFF54965A,-.47f,.57f)
            hill(0xFF326D46,.05f,.77f)
        }
        for(i in -4..7) drawLine(Color(0xFFCEE288),Offset(w*.63f+i*w*.025f,h*.79f),Offset(i*w*.2f,h),h*.025f)
        val x=w*.27f
        drawRect(Color(0xFFFFF0C3),Offset(x,h*.4f),Size(h*.39f,h*.24f))
        drawRect(ink,Offset(x+h*.15f,h*.49f),Size(h*.09f,h*.15f))
        drawPath(Path().apply { moveTo(x-h*.06f,h*.42f);lineTo(x+h*.19f,h*.22f);lineTo(x+h*.45f,h*.42f);close() },Color(0xFFE38854))
        for(i in 0..2) {
            val p=Offset(w*.10f+i*h*.15f,h*(.39f+i*.055f))
            drawLine(ink,p,p+Offset(0f,h*.25f),h*.025f)
            drawCircle(Color(0xFF225942),h*.125f,p)
        }
    }
}
data class FarmTask(val name: String, val done: Boolean = false)
