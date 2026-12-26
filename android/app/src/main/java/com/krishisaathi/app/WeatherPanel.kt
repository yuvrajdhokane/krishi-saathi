package com.krishisaathi.app

import androidx.compose.foundation.layout.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import org.json.JSONObject
import java.net.URL
import javax.net.ssl.HttpsURLConnection

@Composable
fun WeatherPanel(mr:Boolean) {
    fun tr(en:String,local:String)=if(mr)local else en
    var latitude by remember { mutableStateOf("") }
    var longitude by remember { mutableStateOf("") }
    var result by remember { mutableStateOf("") }
    var loading by remember { mutableStateOf(false) }
    val scope = rememberCoroutineScope()
    val lat = latitude.decimalInput().toDoubleOrNull()
    val lon = longitude.decimalInput().toDoubleOrNull()
    Text(tr("Live farm weather","शेतातील हवामान"), style=MaterialTheme.typography.titleLarge)
    Text(tr("Enter your farm coordinates. Forecast source: Open-Meteo.","शेताचे अक्षांश आणि रेखांश भरा. अंदाज Open-Meteo कडून मिळतो."))
    OutlinedTextField(latitude,{latitude=it},label={Text(tr("Latitude","अक्षांश"))},modifier=Modifier.fillMaxWidth())
    OutlinedTextField(longitude,{longitude=it},label={Text(tr("Longitude","रेखांश"))},modifier=Modifier.fillMaxWidth())
    Button(enabled=!loading && lat != null && lon != null && lat in -90.0..90.0 && lon in -180.0..180.0,onClick={
        loading=true
        result=""
        scope.launch {
            try {
                result=withContext(Dispatchers.IO) {
                    val url=URL("https://api.open-meteo.com/v1/forecast?latitude="+lat+"&longitude="+lon+"&current=temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m&daily=precipitation_probability_max&timezone=auto&forecast_days=1")
                    val c=url.openConnection() as HttpsURLConnection
                    c.connectTimeout=10000
                    c.readTimeout=10000
                    try {
                        val j=JSONObject(c.inputStream.bufferedReader().use { it.readText() })
                        val now=j.getJSONObject("current")
                        val rain=j.getJSONObject("daily").getJSONArray("precipitation_probability_max").optDouble(0)
                        tr("Forecast time: ","अंदाजाची वेळ · ")+now.getString("time")+tr("\nTemperature: ","\nतापमान · ")+now.getDouble("temperature_2m")+tr(" °C\nHumidity: "," °C\nआर्द्रता · ")+now.getDouble("relative_humidity_2m")+tr("%\nWind: ","%\nवारा · ")+now.getDouble("wind_speed_10m")+tr(" km/h\nRain probability today: "," किमी/तास\nआज पावसाची शक्यता · ")+rain+"%\n"+(if(rain>=60) tr("Review irrigation plans and field conditions before watering.","पाणी देण्याआधी शेताची स्थिती आणि नियोजन तपासा.") else tr("Check soil moisture before deciding irrigation.","पाणी देण्याआधी जमिनीतील ओलावा तपासा."))
                    } finally { c.disconnect() }
                }
            } catch(e: Exception) { result=tr("Forecast unavailable. Check internet and coordinates.","अंदाज उपलब्ध नाही. इंटरनेट आणि ठिकाण तपासा.") }
            finally { loading=false }
        }
    }) { Text(if(loading) tr("Loading...","शोधत आहे…") else tr("Get forecast","अंदाज पाहा")) }
    if(result.isNotBlank()) Text(result)
}
