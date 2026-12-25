package dev.cofob.design.gallery.pages

import android.icu.number.Notation
import android.icu.number.Precision
import android.icu.util.Currency
import android.icu.util.MeasureUnit
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.unit.dp
import dev.cofob.design.cfFormatNumber
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Page
import java.util.Locale

@Composable
fun FormatNumberExample() {
    Text(cfFormatNumber(1284300))
}

@Composable
fun FormatNumberFormatExample() {
    val views = cfFormatNumber(1284300) { it.notation(Notation.compactShort()) }
    val uptime = cfFormatNumber(99.97) { it.unit(MeasureUnit.PERCENT).precision(Precision.fixedFraction(2)) }
    val price = cfFormatNumber(12.5) { it.unit(Currency.getInstance("EUR")) }
    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        Text("Views: $views")
        Text("Uptime: $uptime")
        Text("Price: $price")
    }
}

@Composable
fun FormatNumberLocaleExample() {
    Text(cfFormatNumber(1284300.5, Locale.GERMAN))
}

val FormatNumberPage = Page(
    "FormatNumber",
    listOf(
        Example("Basic") { FormatNumberExample() },
        Example("Format") { FormatNumberFormatExample() },
        Example("Locale") { FormatNumberLocaleExample() },
    ),
)
