package dev.cofob.examples.admin.components

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import dev.cofob.design.CfAlert
import dev.cofob.design.CfAlertVariant
import dev.cofob.design.CfButton
import dev.cofob.design.CfButtonVariant
import dev.cofob.design.CfIconButton
import dev.cofob.design.CfNavItem
import dev.cofob.design.CfNavbar
import dev.cofob.design.CfSize
import dev.cofob.design.CfTabNav
import dev.cofob.design.CfTone
import dev.cofob.design.CofobTheme
import dev.cofob.examples.admin.App
import dev.cofob.examples.admin.AppDialog
import dev.cofob.examples.admin.R
import dev.cofob.examples.admin.data.label
import dev.cofob.examples.admin.shell.Commands
import dev.cofob.examples.admin.shell.Notifications

/** Width from which a page has space for the text of its buttons. */
private val textButtonWidth = 600.dp

/**
 * A page with its bar at the top.
 *
 * @param onBack shows a button that goes back.
 * @param status is next to the title.
 * @param scrollable turn it off for a list that scrolls itself.
 * @param footer stays at the bottom.
 */
@Composable
fun Page(
    app: App,
    title: String,
    onBack: (() -> Unit)? = null,
    status: @Composable () -> Unit = {},
    actions: @Composable (wide: Boolean) -> Unit = {},
    scrollable: Boolean = true,
    footer: @Composable () -> Unit = {},
    content: @Composable ColumnScope.() -> Unit,
) = BoxWithConstraints(Modifier.fillMaxSize().background(CofobTheme.colors.canvas)) {
    val wide = maxWidth >= textButtonWidth
    val store = app.store
    Column {
        CfNavbar(
            {
                Row(horizontalArrangement = Arrangement.spacedBy(CofobTheme.metrics.space3), verticalAlignment = Alignment.CenterVertically) {
                    Text(title, Modifier.weight(1f, fill = false).semantics { heading() }, overflow = TextOverflow.Ellipsis, maxLines = 1)
                    if (wide) status()
                }
            },
            navigation = { onBack?.let { IconAction("Back", R.drawable.ic_arrow_left, onClick = it) } },
        ) {
            actions(wide)
            if (wide) {
                CfButton({ app.navigator.dialog = AppDialog.Commands }, variant = CfButtonVariant.Secondary, leading = { AppIcon(R.drawable.ic_search) }) {
                    Text("Search")
                }
            } else {
                CfIconButton({ app.navigator.dialog = AppDialog.Commands }, "Search", variant = CfButtonVariant.Ghost) { AppIcon(R.drawable.ic_search) }
            }
            Notifications(app)
        }
        if (store.settings.failing) {
            CfAlert(title = "All requests fail", tone = CfTone.Warning, variant = CfAlertVariant.Banner) {
                CfButton({ store.updateSettings { it.copy(failing = false) } }, variant = CfButtonVariant.Secondary, size = CfSize.Sm) { Text("Turn off") }
            }
        }
        val scroll = if (scrollable) Modifier.verticalScroll(rememberScrollState()) else Modifier
        Stack(Modifier.weight(1f).then(scroll).padding(CofobTheme.metrics.space4)) {
            if (!wide) status()
            content()
        }
        footer()
    }
}

/** The main action of a page: a text in a wide window, and an icon on a phone. */
@Composable
fun MainAction(wide: Boolean, label: String, onClick: () -> Unit) {
    if (wide) {
        CfButton(onClick) { Text(label) }
    } else {
        CfIconButton(onClick, label, variant = CfButtonVariant.Primary) { AppIcon(R.drawable.ic_plus) }
    }
}

/** The content with panels beside it in a wide window, and under it in a narrow one. */
@Composable
fun Columns(side: List<@Composable () -> Unit>, content: @Composable ColumnScope.() -> Unit) = BoxWithConstraints {
    if (maxWidth >= 1200.dp) {
        Row(horizontalArrangement = Arrangement.spacedBy(CofobTheme.metrics.space4)) {
            Stack(Modifier.weight(2f), content = content)
            Stack(Modifier.weight(1f)) { side.forEach { it() } }
        }
    } else {
        Stack {
            content()
            Grid(480.dp, items = side)
        }
    }
}

/**
 * A list that scrolls itself, with [panels] beside it in a wide window. In a narrow one, tabs switch between the two.
 *
 * @param list gets a modifier with its height.
 */
@Composable
fun ColumnScope.ListWithPanels(listLabel: String, panelsLabel: String, panels: @Composable () -> Unit, list: @Composable (Modifier) -> Unit) =
    BoxWithConstraints(Modifier.weight(1f)) {
        var showPanels by rememberSaveable { mutableStateOf(false) }
        val scrolling = @Composable { modifier: Modifier -> Stack(modifier.verticalScroll(rememberScrollState())) { panels() } }
        if (maxWidth >= 1000.dp) {
            Row(horizontalArrangement = Arrangement.spacedBy(CofobTheme.metrics.space4)) {
                list(Modifier.weight(2f))
                scrolling(Modifier.weight(1f))
            }
        } else {
            Stack {
                CfTabNav(
                    listOf(
                        CfNavItem(listLabel, !showPanels) { showPanels = false },
                        CfNavItem(panelsLabel, showPanels) { showPanels = true },
                    ),
                    label = "Pages of $listLabel",
                )
                if (showPanels) scrolling(Modifier.weight(1f)) else list(Modifier.weight(1f))
            }
        }
    }
