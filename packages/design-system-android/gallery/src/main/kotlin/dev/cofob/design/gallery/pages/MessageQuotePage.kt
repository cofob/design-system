package dev.cofob.design.gallery.pages

import androidx.compose.foundation.Image
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.unit.dp
import dev.cofob.design.CfMessageQuote
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Page
import dev.cofob.design.gallery.heart

@Composable
fun MessageQuoteExample() {
    CfMessageQuote("Ada", "Can you bring the map?")
}

@Composable
fun MessageQuoteLinkExample() {
    CfMessageQuote("Pinned message", "The meeting point is the north gate.", onClick = {})
}

@Composable
fun MessageQuoteButtonsExample() {
    var status by remember { mutableStateOf("") }
    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        CfMessageQuote(
            "Ada",
            "Photo",
            leading = { Image(heart(), contentDescription = null) },
            onClick = { status = "Opened" },
            onRemove = { status = "Removed" },
            removeLabel = "Cancel the answer",
        )
        if (status.isNotEmpty()) Text(status)
    }
}

val MessageQuotePage = Page(
    "MessageQuote",
    listOf(
        Example("Basic") { MessageQuoteExample() },
        Example("Link") { MessageQuoteLinkExample() },
        Example("Buttons") { MessageQuoteButtonsExample() },
    ),
)
