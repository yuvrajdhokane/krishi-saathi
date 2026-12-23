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
fun WeatherPanel() {
    var latitude by remember { mutableStateOf("") }
    var longitude by remember { mutableStateOf("") }
    var result by remember { mutableStateOf("") }
    var loading by remember { mutableStateOf(false) }
    val scope = rememberCoroutineScope()
    val lat = latitude.toDoubleOrNull()
    val lon = longitude.toDoubleOrNull()
    Text("Live farm weather", style=MaterialTheme.typography.titleLarge)
    Text("Enter your farm coordinates. Forecast source: Open-Meteo.")
    OutlinedTextField(latitude,{latitude=it},label={Text("Latitude")},modifier=Modifier.fillMaxWidth())
    OutlinedTextField(longitude,{longitude=it},label={Text("Longitude")},modifier=Modifier.fillMaxWidth())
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
                        "Forecast time: "+now.getString("time")+"\nTemperature: "+now.getDouble("temperature_2m")+" °C\nHumidity: "+now.getDouble("relative_humidity_2m")+"%\nWind: "+now.getDouble("wind_speed_10m")+" km/h\nRain probability today: "+rain+"%\n"+(if(rain>=60) "Review irrigation plans and field conditions before watering." else "Check soil moisture before deciding irrigation.")
                    } finally { c.disconnect() }
                }
            } catch(e: Exception) { result="Forecast unavailable. Check internet and coordinates." }
            finally { loading=false }
        }
    }) { Text(if(loading) "Loading..." else "Get forecast") }
    if(result.isNotBlank()) Text(result)
}
