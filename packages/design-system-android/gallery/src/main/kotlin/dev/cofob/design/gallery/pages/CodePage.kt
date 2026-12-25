package dev.cofob.design.gallery.pages

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.withStyle
import androidx.compose.ui.unit.dp
import dev.cofob.design.CfCode
import dev.cofob.design.CfCopyState
import dev.cofob.design.CfTypography
import dev.cofob.design.CofobTheme
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Page
import kotlin.time.Duration.Companion.seconds

@Composable
fun CodeExample() {
    Text(
        buildAnnotatedString {
            append("Run ")
            withStyle(CfTypography.code) { append("npm ci") }
            append(" before the build.")
        },
    )
}

@Composable
fun CodeClickExample() {
    CfCode("npm ci", copyable = true)
}

@Composable
fun CodeValueExample() {
    CfCode("4f1c2ab", copyable = true, copyValue = "4f1c2ab9d07e35c8b1f6a2d4e90c7b8135fa6e02")
}

@Composable
fun CodeLabelsExample() {
    var copied by remember { mutableIntStateOf(0) }
    Column(verticalArrangement = Arrangement.spacedBy(16.dp)) {
        CfCode(
            "relay:2.4.0",
            copyable = true,
            copyLabel = "Copy the image name",
            copiedLabel = "Image name copied",
            copyErrorLabel = "Copy it by hand",
            copyResetAfter = 4.seconds,
            onCopyStateChange = { if (it == CfCopyState.Copied) copied++ },
        )
        Text("Copied: $copied", color = CofobTheme.colors.textMuted)
    }
}

@Composable
fun CodeListExample() {
    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        CfCode("main")
        CfCode("registry.example.com/relay@sha256:9f2b6c1d04e7a35c8b1f")
    }
}

val CodePage = Page(
    "Code",
    listOf(
        Example("Basic") { CodeExample() },
        Example("Copy with a click") { CodeClickExample() },
        Example("Other text to copy") { CodeValueExample() },
        Example("Copy labels") { CodeLabelsExample() },
        Example("In a list") { CodeListExample() },
    ),
)
