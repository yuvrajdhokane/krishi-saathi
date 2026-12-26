package com.krishisaathi.app

import androidx.compose.foundation.layout.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.compose.ui.text.input.PasswordVisualTransformation
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import org.json.JSONObject
import java.net.URL
import java.net.URLEncoder
import javax.net.ssl.HttpsURLConnection

@Composable
fun LiveMarketPanel(mr:Boolean) {
    fun tr(en:String,local:String)=if(mr)local else en
    var key by remember { mutableStateOf("") }
    var state by remember { mutableStateOf("Maharashtra") }
    var commodity by remember { mutableStateOf("Onion") }
    var district by remember { mutableStateOf("") }
    var rows by remember { mutableStateOf(emptyList<String>()) }
    var status by remember { mutableStateOf("") }
    var busy by remember { mutableStateOf(false) }
    val scope=rememberCoroutineScope()
    Text(tr("Live mandi prices","प्रकाशित बाजारभाव"),style=MaterialTheme.typography.titleLarge)
    Text(tr("Source: data.gov.in / AGMARKNET. Published arrival dates may lag today.","स्रोत data.gov.in / AGMARKNET. भावांची तारीख तपासा. बाजार शोधताना नावं इंग्रजीत भरा."))
    OutlinedTextField(key,{key=it},label={Text(tr("Data.gov.in API key","Data.gov.in API की"))},visualTransformation=PasswordVisualTransformation(),modifier=Modifier.fillMaxWidth())
    OutlinedTextField(state,{state=it},label={Text(tr("State","राज्य"))},modifier=Modifier.fillMaxWidth())
    OutlinedTextField(district,{district=it},label={Text(tr("District (optional)","जिल्हा (ऐच्छिक)"))},modifier=Modifier.fillMaxWidth())
    OutlinedTextField(commodity,{commodity=it},label={Text(tr("Commodity","शेतमाल"))},modifier=Modifier.fillMaxWidth())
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
                            r.optString("market")+" • "+r.optString("district")+"\n"+r.optString("commodity")+" / "+r.optString("variety")+tr("\nArrival: ","\nआवक दिनांक · ")+r.optString("arrival_date")+tr("\nMin / Modal / Max (₹ per quintal): ","\nकिमान / प्रचलित / कमाल (₹ प्रति क्विंटल) · ")+r.optString("min_price")+" / "+r.optString("modal_price")+" / "+r.optString("max_price")
                        }
                    } finally { c.disconnect() }
                }
                status=if(rows.isEmpty()) tr("No matching published records.","या शोधासाठी भाव उपलब्ध नाहीत.") else tr("Showing ","एकूण ")+rows.size+tr(" records (up to 50)."," नोंदी (जास्तीत जास्त ५०).")
            } catch(e:Exception) { status=tr("Could not retrieve prices. Verify API key, filters and internet connection.","भाव मिळाले नाहीत. API की, शोध आणि इंटरनेट तपासा.") }
            finally { busy=false }
        }
    }) { Text(if(busy) tr("Fetching...","भाव शोधत आहे…") else tr("Fetch published prices","प्रकाशित भाव पाहा")) }
    Text(status)
    rows.forEach { value -> Card(Modifier.fillMaxWidth()) { Text(value,Modifier.padding(12.dp)) } }
}
