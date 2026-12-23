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
fun ScanPanel() {
    val context=LocalContext.current
    var devanagari by remember { mutableStateOf(false) }
    var output by remember { mutableStateOf("") }
    var busy by remember { mutableStateOf(false) }
    val picker=rememberLauncherForActivityResult(ActivityResultContracts.GetContent()) { uri ->
        if(uri!=null) {
            busy=true
            try {
                val image=InputImage.fromFilePath(context,uri)
                val client=if(devanagari) TextRecognition.getClient(DevanagariTextRecognizerOptions.Builder().build()) else TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS)
                client.process(image).addOnSuccessListener { output=it.text.ifBlank { "No readable text found." } }.addOnFailureListener { output="Unable to read image." }.addOnCompleteListener { busy=false;client.close() }
            } catch(e: Exception) { busy=false;output="Unable to open image." }
        }
    }
    Text("Receipt scanner",style=MaterialTheme.typography.titleLarge)
    Row { Checkbox(devanagari,{devanagari=it}); Text("Marathi / Devanagari") }
    Button(enabled=!busy,onClick={picker.launch("image/*")}) { Text(if(busy) "Reading..." else "Choose receipt photo") }
    OutlinedTextField(output,{output=it},label={Text("Review extracted text")},modifier=Modifier.fillMaxWidth())
    Text("Verify all amounts manually before entering them in the ledger.")
}
