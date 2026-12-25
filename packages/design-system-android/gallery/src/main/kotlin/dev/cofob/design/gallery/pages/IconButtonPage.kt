package dev.cofob.design.gallery.pages

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Row
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.toggleableState
import androidx.compose.ui.state.ToggleableState
import androidx.compose.ui.unit.dp
import dev.cofob.design.CfButtonGroup
import dev.cofob.design.CfButtonVariant
import dev.cofob.design.CfIconButton
import dev.cofob.design.CfIconButtonSize
import dev.cofob.design.CfTone
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Icons
import dev.cofob.design.gallery.Page
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

@Composable
fun IconButtonExample() {
    CfIconButton(onClick = {}, label = "Add item") { Icon(Icons.Plus, contentDescription = null) }
}

@Composable
fun IconButtonVariantsExample() {
    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        CfIconButton(onClick = {}, label = "Add", variant = CfButtonVariant.Primary) { Icon(Icons.Plus, null) }
        CfIconButton(onClick = {}, label = "Edit") { Icon(Icons.Pencil, null) }
        CfIconButton(onClick = {}, label = "Share", variant = CfButtonVariant.Ghost) { Icon(Icons.Share2, null) }
        CfIconButton(onClick = {}, label = "Delete", variant = CfButtonVariant.Danger) { Icon(Icons.Trash2, null) }
    }
}

@Composable
fun IconButtonTonesExample() {
    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        CfIconButton(onClick = {}, label = "Approve", tone = CfTone.Success) { Icon(Icons.Check, null) }
        CfIconButton(onClick = {}, label = "Reject", tone = CfTone.Danger) { Icon(Icons.X, null) }
    }
}

@Composable
fun IconButtonSizesExample() {
    Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
        CfIconButton(onClick = {}, label = "Extra small", size = CfIconButtonSize.Xs) { Icon(Icons.Plus, null) }
        CfIconButton(onClick = {}, label = "Small", size = CfIconButtonSize.Sm) { Icon(Icons.Plus, null) }
        CfIconButton(onClick = {}, label = "Medium", size = CfIconButtonSize.Md) { Icon(Icons.Plus, null) }
        CfIconButton(onClick = {}, label = "Large", size = CfIconButtonSize.Lg) { Icon(Icons.Plus, null) }
    }
}

@Composable
fun IconButtonTooltipExample() {
    CfButtonGroup(
        "Selected objects",
        { CfIconButton(onClick = {}, label = "Duplicate", tooltip = true) { Icon(Icons.Copy, null) } },
        { CfIconButton(onClick = {}, label = "Delete", tooltip = true) { Icon(Icons.Trash2, null) } },
    )
}

@Composable
fun IconButtonTextExample() {
    CfIconButton(onClick = {}, label = "Bold") { Text("B") }
}

@Composable
fun IconButtonLoadingExample(initial: Boolean = false) {
    var loading by remember { mutableStateOf(initial) }
    val scope = rememberCoroutineScope()
    CfIconButton(
        label = "Refresh",
        loading = loading,
        onClick = {
            scope.launch {
                loading = true
                delay(2000)
                loading = false
            }
        },
    ) {
        Icon(Icons.RefreshCw, null)
    }
}

@Composable
fun IconButtonToggleExample() {
    var pinned by remember { mutableStateOf(false) }
    CfIconButton(
        onClick = { pinned = !pinned },
        label = "Pin note",
        modifier = Modifier.semantics { toggleableState = ToggleableState(pinned) },
        variant = if (pinned) CfButtonVariant.Primary else CfButtonVariant.Secondary,
    ) {
        Icon(Icons.Pin, null)
    }
}

@Composable
fun IconButtonBadgeExample() {
    Row(horizontalArrangement = Arrangement.spacedBy(16.dp)) {
        CfIconButton(onClick = {}, label = "Notifications", badge = 3) { Icon(Icons.Bell, null) }
        CfIconButton(onClick = {}, label = "Inbox", badge = 120, badgeLabel = "120 unread") { Icon(Icons.Inbox, null) }
        CfIconButton(onClick = {}, label = "Messages", dot = true) { Icon(Icons.MessageSquare, null) }
    }
}

val IconButtonPage = Page(
    "IconButton",
    listOf(
        Example("Basic") { IconButtonExample() },
        Example("Variants") { IconButtonVariantsExample() },
        Example("Tones") { IconButtonTonesExample() },
        Example("Sizes") { IconButtonSizesExample() },
        Example("Tooltip") { IconButtonTooltipExample() },
        Example("Text content") { IconButtonTextExample() },
        Example("Loading") { IconButtonLoadingExample(initial = true) },
        Example("Toggle") { IconButtonToggleExample() },
        Example("Count and dot") { IconButtonBadgeExample() },
    ),
    control = true,
)
