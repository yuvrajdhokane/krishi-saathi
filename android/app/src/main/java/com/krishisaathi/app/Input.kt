package com.krishisaathi.app

internal fun String.decimalInput() = buildString {
    for (c in this@decimalInput.trim()) append(if (c in '०'..'९') '0' + (c - '०') else c)
}
