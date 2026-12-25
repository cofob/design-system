package dev.cofob.design.gallery.pages

import androidx.compose.foundation.layout.height
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import dev.cofob.design.CfButton
import dev.cofob.design.CfButtonVariant
import dev.cofob.design.CfOrientation
import dev.cofob.design.CfPaneSize
import dev.cofob.design.CfPanel
import dev.cofob.design.CfSplitter
import dev.cofob.design.CfSplitterPane
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Page
import dev.cofob.design.rememberCfSplitterState

@Composable
fun SplitterExample() {
    CfSplitter(
        listOf(
            CfSplitterPane("notes", "Notes", CfPaneSize.Fixed(160.dp)) { CfPanel { Text("Notes") } },
            CfSplitterPane("text") { CfPanel { Text("Text of the note") } },
        ),
        Modifier.height(160.dp),
    )
}

@Composable
fun SplitterVerticalExample() {
    CfSplitter(
        listOf(
            CfSplitterPane("query", "Query", CfPaneSize.Share(0.5f)) { CfPanel { Text("Query") } },
            CfSplitterPane("result") { CfPanel { Text("Result") } },
        ),
        Modifier.height(224.dp),
        orientation = CfOrientation.Vertical,
    )
}

@Composable
fun SplitterLimitsExample() {
    CfSplitter(
        listOf(
            CfSplitterPane(
                "folders",
                "Folders",
                CfPaneSize.Fixed(100.dp),
                min = CfPaneSize.Fixed(80.dp),
                max = CfPaneSize.Fixed(240.dp),
            ) { CfPanel { Text("Folders") } },
            CfSplitterPane("messages", min = CfPaneSize.Fixed(80.dp)) { CfPanel { Text("Messages") } },
            CfSplitterPane(
                "message",
                "Message",
                CfPaneSize.Share(0.4f),
                min = CfPaneSize.Share(0.2f),
                max = CfPaneSize.Share(0.6f),
            ) { CfPanel { Text("Message") } },
        ),
        Modifier.height(160.dp),
    )
}

@Composable
fun SplitterSavedExample() {
    var saved by remember { mutableStateOf(mapOf("outline" to 140.dp)) }
    CfSplitter(
        listOf(
            CfSplitterPane("outline", "Outline", CfPaneSize.Fixed(200.dp)) { CfPanel { Text("Outline") } },
            CfSplitterPane("page") { CfPanel { Text("Page") } },
        ),
        Modifier.height(160.dp),
        rememberCfSplitterState(saved),
    ) { saved = it }
    Text("Saved: $saved")
}

@Composable
fun SplitterControlledExample() {
    val state = rememberCfSplitterState()
    CfSplitter(
        listOf(
            CfSplitterPane("chats", "Chats", CfPaneSize.Fixed(100.dp)) { CfPanel { Text("Chats") } },
            CfSplitterPane("chat") { CfPanel { Text("Chat") } },
            CfSplitterPane("profile", "Profile", CfPaneSize.Fixed(100.dp)) { CfPanel { Text("Profile") } },
        ),
        Modifier.height(160.dp),
        state,
    )
    CfButton(onClick = { state.sizes = emptyMap() }, variant = CfButtonVariant.Secondary) { Text("Reset sizes") }
}

@Composable
fun SplitterNestedExample() {
    CfSplitter(
        listOf(
            CfSplitterPane("drawing") { CfPanel { Text("Drawing") } },
            CfSplitterPane("tools", "Tools", CfPaneSize.Fixed(180.dp)) {
                CfSplitter(
                    listOf(
                        CfSplitterPane("layers", "Layers", CfPaneSize.Share(0.5f)) {
                            CfPanel(title = "Layers") { Text("Background, Logo") }
                        },
                        CfSplitterPane("colors") { CfPanel(title = "Colors") { Text("Blue, Gray") } },
                    ),
                    orientation = CfOrientation.Vertical,
                )
            },
        ),
        Modifier.height(288.dp),
    )
}

val SplitterPage = Page(
    "Splitter",
    listOf(
        Example("Basic") { SplitterExample() },
        Example("Below each other") { SplitterVerticalExample() },
        Example("Smallest and largest sizes") { SplitterLimitsExample() },
        Example("Saved sizes") { SplitterSavedExample() },
        Example("Controlled") { SplitterControlledExample() },
        Example("Nested") { SplitterNestedExample() },
    ),
)
