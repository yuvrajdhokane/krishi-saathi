package com.krishisaathi.app

import android.app.*
import android.content.*
import android.content.pm.PackageManager
import android.os.Build
import androidx.work.*
import org.json.JSONArray
import org.json.JSONObject
import org.jsoup.Jsoup
import java.util.concurrent.TimeUnit

internal object SchemeFeed {
    const val crop="https://krishi.maharashtra.gov.in/Site/Common/ViewGr.aspx?Doctype=ed5a4ceb-ad07-4189-b236-f9d191d5752d%3FMenuID%3D2918"
    const val dbt="https://mahadbt.maharashtra.gov.in/Farmer/Login/Login"
    val sources=mapOf("insurance" to crop,"dbt" to dbt)
    val portals=sources+mapOf(
        "pmfby" to "https://pmfby.gov.in/",
        "kisan" to "https://pmkisan.gov.in/",
        "agri" to "https://krishi.maharashtra.gov.in/",
        "namo" to "https://nsmny.mahait.org/",
        "dbt0" to "https://mahadbt.maharashtra.gov.in/Farmer/SchemeData/SchemeData?str=E9DDFA703C38E51AC7B56240D6D84F28",
        "dbt1" to "https://mahadbt.maharashtra.gov.in/Farmer/SchemeData/SchemeData?str=E9DDFA703C38E51A23C0254248DAFF28",
        "dbt2" to "https://mahadbt.maharashtra.gov.in/Farmer/SchemeData/SchemeData?str=E9DDFA703C38E51ACA98B76653871714",
        "dbt3" to "https://mahadbt.maharashtra.gov.in/Farmer/SchemeData/SchemeData?str=E9DDFA703C38E51A986837A04E50D9EF",
        "dbt4" to "https://mahadbt.maharashtra.gov.in/Farmer/SchemeData/SchemeData?str=E9DDFA703C38E51AD8FABF0B538FA508",
        "dbt5" to "https://mahadbt.maharashtra.gov.in/Farmer/SchemeData/SchemeData?str=E9DDFA703C38E51AB73A8DEE20C41691",
        "dbt6" to "https://mahadbt.maharashtra.gov.in/Farmer/SchemeData/SchemeData?str=E9DDFA703C38E51A41E9076B9F87E641",
        "dbt7" to "https://mahadbt.maharashtra.gov.in/Farmer/SchemeData/SchemeData?str=E9DDFA703C38E51AA76CB4993576E544"
    )

    fun extract(source:String,html:String):List<String> {
        val doc=Jsoup.parse(html)
        val entries=if(source=="insurance"){
            doc.select("tr").mapNotNull { tr ->
                val cells=tr.children().toList().filter { it.tagName()=="td" }.map { it.text().trim() }
                if(cells.size<4 || !cells[0].trim('.').matches(Regex("[0-9०-९]+")) ||
                    !cells[3].matches(Regex("[0-9०-९]{1,2}[-/.][0-9०-९]{1,2}[-/.][0-9०-९]{4}")) ||
                    !(cells[1]+" "+cells[2]).contains(Regex("विमा|insurance|PMFBY",RegexOption.IGNORE_CASE))) null
                else cells[3]+" · "+cells[1]
            }
        }else{
            val items=doc.select("a[href*=SchemeData]").map { it.text().trim() }.filter { it.length in 5..300 }.toMutableList()
            if(items.size<2) return emptyList()
            val content=doc.body().text()
            val notice=content.substringAfter("शेतकरी बंधू भगिनींसाठी महत्वाची सुचना","").substringBefore("अर्जाची सद्यस्थिती तपासा","").trim(' ',':')
            if(notice.length in 20..4500)items.add(0,notice)
            items
        }
        return entries.distinct().take(60)
    }
    fun changes(seen:Set<String>?,current:List<String>)=
        if(seen==null) emptyList() else current.distinct().filterNot { it in seen }
}

internal object SchemeAlerts {
    private const val job="government_scheme_check"
    private const val channel="scheme_updates"
    const val action="com.krishisaathi.app.SCHEMES"
    fun prefs(c:Context)=c.getSharedPreferences(job,Context.MODE_PRIVATE)
    fun enabled(c:Context)=prefs(c).getBoolean("enabled",false)
    fun allowed(c:Context):Boolean {
        val manager=c.getSystemService(NotificationManager::class.java)
        return (Build.VERSION.SDK_INT<33||c.checkSelfPermission(android.Manifest.permission.POST_NOTIFICATIONS)==PackageManager.PERMISSION_GRANTED)
            && manager.areNotificationsEnabled() && (Build.VERSION.SDK_INT<26||manager.getNotificationChannel(channel)?.importance!=NotificationManager.IMPORTANCE_NONE)
    }
    fun configure(c:Context,on:Boolean){
        val manager=c.getSystemService(NotificationManager::class.java)
        if(Build.VERSION.SDK_INT>=26)manager.createNotificationChannel(NotificationChannel(channel,"शासकीय योजना • Scheme alerts",NotificationManager.IMPORTANCE_DEFAULT))
        val wm=WorkManager.getInstance(c)
        prefs(c).edit().putBoolean("enabled",on).apply()
        if(!on){
            wm.cancelUniqueWork(job)
            manager.cancel(21470)
            return
        }
        val constraints=Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build()
        val check=PeriodicWorkRequestBuilder<SchemeWorker>(6,TimeUnit.HOURS).setConstraints(constraints).build()
        wm.enqueueUniquePeriodicWork(job,ExistingPeriodicWorkPolicy.KEEP,check)
    }
    fun snapshot(c:Context):String {
        val data=JSONObject().put("enabled",enabled(c)).put("allowed",allowed(c))
        for(key in SchemeFeed.sources.keys) {
            val p=prefs(c)
            data.put(key,JSONObject().put("rows",JSONArray(p.getString(key,"[]")))
                .put("time",p.getLong(key+"time",0)).put("error",p.getBoolean(key+"error",false)))
        }
        return data.toString()
    }
    @Synchronized
    fun refresh(c:Context,force:Boolean):Boolean{
        val p=prefs(c)
        var success=true
        val additions=mutableListOf<String>()
        for((key,url) in SchemeFeed.sources){
            if(!force && System.currentTimeMillis()-p.getLong(key+"time",0)<900000L)continue
            try{
                val html=Jsoup.connect(url).userAgent("KrishiSaathi/0.9 (Android)").timeout(14000)
                    .maxBodySize(2500000).execute().body()
                val rows=SchemeFeed.extract(key,html)
                require(rows.isNotEmpty())
                val seen=p.getStringSet(key+"seen",null)
                additions.addAll(SchemeFeed.changes(seen,rows))
                val retained=(rows+seen.orEmpty()).distinct().take(350).toSet()
                p.edit().putString(key,JSONArray(rows.map { it.take(350) }).toString())
                    .putStringSet(key+"seen",retained).putLong(key+"time",System.currentTimeMillis())
                    .putBoolean(key+"error",false).apply()
            }catch(_:Exception){
                success=false
                p.edit().putBoolean(key+"error",true).apply()
            }
        }
        if(additions.isNotEmpty() && enabled(c) && allowed(c)){
            val manager=c.getSystemService(NotificationManager::class.java)
            val open=PendingIntent.getActivity(c,21470,Intent(c,FarmHome::class.java).setAction(action)
                .addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_SINGLE_TOP),PendingIntent.FLAG_IMMUTABLE)
            val b=if(Build.VERSION.SDK_INT>=26)Notification.Builder(c,channel) else Notification.Builder(c)
            val note=b.setSmallIcon(android.R.drawable.ic_dialog_info)
                .setContentTitle("कृषीसाथी • योजना अपडेट ("+additions.size+")")
                .setContentText(additions.first().take(150))
                .setStyle(Notification.BigTextStyle().bigText(additions.take(3).joinToString("\n"){it.take(180)}))
                .setAutoCancel(true).setContentIntent(open).build()
            try{manager.notify(21470,note)}catch(_:SecurityException){}
        }
        return success
    }
}

class SchemeWorker(context:Context,params:WorkerParameters):Worker(context,params){
    override fun doWork():Result {
        if(!SchemeAlerts.enabled(applicationContext))return Result.success()
        val ok=SchemeAlerts.refresh(applicationContext,false)
        return if(ok||runAttemptCount>=2) Result.success() else Result.retry()
    }
}
