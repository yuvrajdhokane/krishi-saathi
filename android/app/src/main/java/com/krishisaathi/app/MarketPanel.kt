package com.krishisaathi.app

import android.content.Intent
import android.net.Uri
import androidx.compose.foundation.layout.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext

@Composable
fun MarketPanel(mr:Boolean) {
    fun tr(en:String,local:String)=if(mr)local else en
    val context=LocalContext.current
    var quantity by remember { mutableStateOf("") }
    var priceA by remember { mutableStateOf("") }
    var priceB by remember { mutableStateOf("") }
    var costA by remember { mutableStateOf("") }
    var costB by remember { mutableStateOf("") }
    Text(tr("Market comparison","बाजारांची तुलना"),style=MaterialTheme.typography.titleLarge)
    Text(tr("Enter verified market quotes manually. Prices are not fetched automatically.","तुलनेसाठी दोन्ही बाजारांचे खात्री केलेले भाव आणि खर्च भरा."))
    TextButton(onClick={runCatching { context.startActivity(Intent(Intent.ACTION_VIEW,Uri.parse("https://agmarknet.gov.in/"))) }}) { Text(tr("Open official AGMARKNET portal","अधिकृत AGMARKNET पोर्टल उघडा")) }
    OutlinedTextField(quantity,{quantity=it},label={Text(tr("Quantity (quintals)","प्रमाण (क्विंटल)"))})
    OutlinedTextField(priceA,{priceA=it},label={Text(tr("Market A price per quintal","पहिला बाजार • प्रति क्विंटल भाव"))})
    OutlinedTextField(costA,{costA=it},label={Text(tr("Market A total costs","पहिला बाजार • एकूण खर्च"))})
    OutlinedTextField(priceB,{priceB=it},label={Text(tr("Market B price per quintal","दुसरा बाजार • प्रति क्विंटल भाव"))})
    OutlinedTextField(costB,{costB=it},label={Text(tr("Market B total costs","दुसरा बाजार • एकूण खर्च"))})
    val values=listOf(quantity,priceA,costA,priceB,costB).map { it.decimalInput().toDoubleOrNull() }
    if(values.all { it!=null && it.isFinite() && it>=0 }) {
        val q=values[0]!!
        val a=q*values[1]!!-values[2]!!
        val b=q*values[3]!!-values[4]!!
        Text(tr("Market A estimated net: ₹%.2f","पहिल्या बाजारात अंदाजे निव्वळ ₹%.2f").format(a))
        Text(tr("Market B estimated net: ₹%.2f","दुसऱ्या बाजारात अंदाजे निव्वळ ₹%.2f").format(b))
    }
}
