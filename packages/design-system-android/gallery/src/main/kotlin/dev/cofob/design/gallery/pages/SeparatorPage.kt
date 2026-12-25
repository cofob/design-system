package dev.cofob.design.gallery.pages

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.height
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Text
import androidx.compose.material3.VerticalDivider
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import dev.cofob.design.CfButton
import dev.cofob.design.CfButtonVariant
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Page

@Composable
fun SeparatorExample() {
    Column(verticalArrangement = Arrangement.spacedBy(16.dp)) {
        Text("Account settings")
        HorizontalDivider()
        Text("Notification settings")
    }
}

@Composable
fun SeparatorVerticalExample() {
    Row(
        horizontalArrangement = Arrangement.spacedBy(16.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        CfButton(onClick = {}, variant = CfButtonVariant.Ghost) { Text("Undo") }
        VerticalDivider(Modifier.height(24.dp))
        CfButton(onClick = {}, variant = CfButtonVariant.Ghost) { Text("Publish") }
    }
}

val SeparatorPage = Page(
    "Separator",
    listOf(
        Example("Basic") { SeparatorExample() },
        Example("Vertical") { SeparatorVerticalExample() },
    ),
)
