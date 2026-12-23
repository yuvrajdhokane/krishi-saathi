package com.krishisaathi.app

import android.content.Intent
import android.net.Uri
import androidx.compose.foundation.layout.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext

@Composable
fun MarketPanel() {
    val context=LocalContext.current
    var quantity by remember { mutableStateOf("") }
    var priceA by remember { mutableStateOf("") }
    var priceB by remember { mutableStateOf("") }
    var costA by remember { mutableStateOf("") }
    var costB by remember { mutableStateOf("") }
    Text("Market comparison",style=MaterialTheme.typography.titleLarge)
    Text("Enter verified market quotes manually. Prices are not fetched automatically.")
    TextButton(onClick={runCatching { context.startActivity(Intent(Intent.ACTION_VIEW,Uri.parse("https://agmarknet.gov.in/"))) }}) { Text("Open official AGMARKNET portal") }
    OutlinedTextField(quantity,{quantity=it},label={Text("Quantity (quintals)")})
    OutlinedTextField(priceA,{priceA=it},label={Text("Market A price per quintal")})
    OutlinedTextField(costA,{costA=it},label={Text("Market A total costs")})
    OutlinedTextField(priceB,{priceB=it},label={Text("Market B price per quintal")})
    OutlinedTextField(costB,{costB=it},label={Text("Market B total costs")})
    val values=listOf(quantity,priceA,costA,priceB,costB).map { it.toDoubleOrNull() }
    if(values.all { it!=null && it.isFinite() && it>=0 }) {
        val q=values[0]!!
        val a=q*values[1]!!-values[2]!!
        val b=q*values[3]!!-values[4]!!
        Text("Market A estimated net: ₹%.2f".format(a))
        Text("Market B estimated net: ₹%.2f".format(b))
    }
}
