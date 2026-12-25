package dev.cofob.design.gallery.pages

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import dev.cofob.design.CfButton
import dev.cofob.design.CfCard
import dev.cofob.design.CfCardPadding
import dev.cofob.design.CfCardVariant
import dev.cofob.design.CfHeading
import dev.cofob.design.CfHeadingSize
import dev.cofob.design.CfSize
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Page
import dev.cofob.design.gallery.Wrap

@Composable
fun CardExample() {
    CfCard { Text("4.2 GB of 10 GB used.") }
}

@Composable
fun CardVariantsExample() {
    Column(verticalArrangement = Arrangement.spacedBy(16.dp)) {
        CfCardVariant.entries.forEach { CfCard(Modifier.fillMaxWidth(), variant = it) { Text(it.name) } }
    }
}

@Composable
fun CardPaddingExample() {
    Wrap {
        CfCard(padding = CfCardPadding.None) { Text("None") }
        CfCard(padding = CfCardPadding.Sm) { Text("Small") }
        CfCard(padding = CfCardPadding.Md) { Text("Medium") }
        CfCard(padding = CfCardPadding.Lg) { Text("Large") }
    }
}

@Composable
fun CardLinkExample() {
    CfCard(onClick = {}) {
        CfHeading("Reports", level = 3, size = CfHeadingSize.Sm)
        Text("Open the weekly summary.")
    }
}

@Composable
fun CardSectionsExample() {
    CfCard(
        header = { CfHeading("Storage", level = 3, size = CfHeadingSize.Sm) },
        footer = { CfButton(onClick = {}, size = CfSize.Sm) { Text("Upgrade") } },
    ) { Text("4.2 GB of 10 GB used.") }
}

val CardPage = Page(
    "Card",
    listOf(
        Example("Basic") { CardExample() },
        Example("Variants") { CardVariantsExample() },
        Example("Padding") { CardPaddingExample() },
        Example("Link") { CardLinkExample() },
        Example("Header and footer") { CardSectionsExample() },
    ),
)
