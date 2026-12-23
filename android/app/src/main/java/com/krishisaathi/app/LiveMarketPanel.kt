package com.krishisaathi.app

import androidx.compose.foundation.layout.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.input.PasswordVisualTransformation
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import org.json.JSONObject
import java.net.URL
import java.net.URLEncoder
import javax.net.ssl.HttpsURLConnection

@Composable
fun LiveMarketPanel() {
    var key by remember { mutableStateOf("") }
    var state by remember { mutableStateOf("Maharashtra") }
    var commodity by remember { mutableStateOf("Onion") }
    var district by remember { mutableStateOf("") }
    var rows by remember { mutableStateOf(emptyList<String>()) }
    var status by remember { mutableStateOf("") }
    var busy by remember { mutableStateOf(false) }
    val scope=rememberCoroutineScope()
    Text("Live mandi prices",style=MaterialTheme.typography.titleLarge)
    Text("Source: data.gov.in / AGMARKNET. Published arrival dates may lag today.")
    OutlinedTextField(key,{key=it},label={Text("Data.gov.in API key")},visualTransformation=PasswordVisualTransformation(),modifier=Modifier.fillMaxWidth())
    OutlinedTextField(state,{state=it},label={Text("State")},modifier=Modifier.fillMaxWidth())
    OutlinedTextField(district,{district=it},label={Text("District (optional)")},modifier=Modifier.fillMaxWidth())
    OutlinedTextField(commodity,{commodity=it},label={Text("Commodity")},modifier=Modifier.fillMaxWidth())
    Button(enabled=!busy && key.isNotBlank() && state.isNotBlank() && commodity.isNotBlank(),onClick={
        val apiKey=key.trim()
        val filters=mapOf("state" to state.trim(),"district" to district.trim(),"commodity" to commodity.trim())
        busy=true; rows=emptyList();status=""
        scope.launch {
            try {
                rows=withContext(Dispatchers.IO) {
                    fun enc(s:String)=URLEncoder.encode(s,"UTF-8")
                    val query="api-key="+enc(apiKey)+"&format=json&limit=50"+filters.filterValues { it.isNotBlank() }.entries.joinToString("") { "&"+enc("filters["+it.key+"]")+"="+enc(it.value) }
                    val url=URL("https://api.data.gov.in/resource/9ef84268-d588-465a-a308-a864a43d0070?"+query)
                    val c=url.openConnection() as HttpsURLConnection
                    c.connectTimeout=15000;c.readTimeout=15000;c.instanceFollowRedirects=false
                    try {
                        if(c.responseCode!=200) throw IllegalStateException("HTTP "+c.responseCode)
                        val json=JSONObject(c.inputStream.bufferedReader().use { it.readText() })
                        val records=json.getJSONArray("records")
                        List(records.length()) { i ->
                            val r=records.getJSONObject(i)
                            r.optString("market")+" • "+r.optString("district")+"\n"+r.optString("commodity")+" / "+r.optString("variety")+"\nArrival: "+r.optString("arrival_date")+"\nMin / Modal / Max (₹ per quintal): "+r.optString("min_price")+" / "+r.optString("modal_price")+" / "+r.optString("max_price")
                        }
                    } finally { c.disconnect() }
                }
                status=if(rows.isEmpty()) "No matching published records." else "Showing "+rows.size+" records (up to 50)."
            } catch(e:Exception) { status="Could not retrieve prices. Verify API key, filters and internet connection." }
            finally { busy=false }
        }
    }) { Text(if(busy) "Fetching..." else "Fetch published prices") }
    Text(status)
    rows.forEach { value -> Card(Modifier.fillMaxWidth()) { Text(value) } }
}
