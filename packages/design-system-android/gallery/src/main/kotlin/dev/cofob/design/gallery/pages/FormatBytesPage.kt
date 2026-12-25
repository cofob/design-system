package dev.cofob.design.gallery.pages

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.unit.dp
import dev.cofob.design.CfByteUnits
import dev.cofob.design.cfFormatBytes
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Page
import java.util.Locale

@Composable
fun FormatBytesExample() {
    Text(cfFormatBytes(1_536_000))
}

@Composable
fun FormatBytesUnitsExample() {
    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        Text("Decimal: ${cfFormatBytes(1_536_000)}")
        Text("Binary: ${cfFormatBytes(1_536_000, CfByteUnits.Binary)}")
    }
}

@Composable
fun FormatBytesLocaleExample() {
    Text(cfFormatBytes(1_536_000, locale = Locale.FRENCH))
}

val FormatBytesPage = Page(
    "FormatBytes",
    listOf(
        Example("Basic") { FormatBytesExample() },
        Example("Units") { FormatBytesUnitsExample() },
        Example("Locale") { FormatBytesLocaleExample() },
    ),
)
