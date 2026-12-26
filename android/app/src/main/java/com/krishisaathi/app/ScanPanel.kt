package com.krishisaathi.app

import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import com.google.mlkit.vision.common.InputImage
import com.google.mlkit.vision.text.TextRecognition
import com.google.mlkit.vision.text.latin.TextRecognizerOptions
import com.google.mlkit.vision.text.devanagari.DevanagariTextRecognizerOptions

@Composable
fun ScanPanel(mr:Boolean) {
    fun tr(en:String,local:String)=if(mr)local else en
    val context=LocalContext.current
    var devanagari by remember(mr) { mutableStateOf(mr) }
    var output by remember { mutableStateOf("") }
    var busy by remember { mutableStateOf(false) }
    val picker=rememberLauncherForActivityResult(ActivityResultContracts.GetContent()) { uri ->
        if(uri!=null) {
            busy=true
            try {
                val image=InputImage.fromFilePath(context,uri)
                val client=if(devanagari) TextRecognition.getClient(DevanagariTextRecognizerOptions.Builder().build()) else TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS)
                client.process(image).addOnSuccessListener { output=it.text.ifBlank { tr("No readable text found.","मजकूर सापडला नाही.") } }.addOnFailureListener { output=tr("Unable to read image.","फोटो वाचता आला नाही.") }.addOnCompleteListener { busy=false;client.close() }
            } catch(e: Exception) { busy=false;output=tr("Unable to open image.","फोटो उघडता आला नाही.") }
        }
    }
    Text(tr("Receipt scanner","बिल स्कॅन करा"),style=MaterialTheme.typography.titleLarge)
    Row { Checkbox(devanagari,{devanagari=it}); Text(tr("Marathi / Devanagari","मराठी / देवनागरी")) }
    Button(enabled=!busy,onClick={picker.launch("image/*")}) { Text(if(busy) tr("Reading...","वाचत आहे…") else tr("Choose receipt photo","बिलाचा फोटो निवडा")) }
    OutlinedTextField(output,{output=it},label={Text(tr("Review extracted text","वाचलेला मजकूर तपासा"))},modifier=Modifier.fillMaxWidth())
    Text(tr("Verify all amounts manually before entering them in the ledger.","हिशोबात नोंद करण्यापूर्वी सर्व रक्कमा तपासा."))
}
