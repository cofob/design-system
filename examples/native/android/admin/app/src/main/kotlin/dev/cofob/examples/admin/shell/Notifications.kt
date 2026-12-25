package dev.cofob.examples.admin.shell

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.widthIn
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import dev.cofob.design.CfButton
import dev.cofob.design.CfButtonVariant
import dev.cofob.design.CfEmptyState
import dev.cofob.design.CfHeading
import dev.cofob.design.CfHeadingSize
import dev.cofob.design.CfIconButton
import dev.cofob.design.CfList
import dev.cofob.design.CfListItem
import dev.cofob.design.CfPopover
import dev.cofob.design.CfSize
import dev.cofob.design.CofobTheme
import dev.cofob.examples.admin.App
import dev.cofob.examples.admin.LocalFormat
import dev.cofob.examples.admin.R
import dev.cofob.examples.admin.components.AppIcon
import dev.cofob.examples.admin.components.Loaded
import dev.cofob.examples.admin.data.Notification
import dev.cofob.examples.admin.store.markNotificationsRead

private const val COUNT = 6

@Composable
fun Notifications(app: App) {
    var open by remember { mutableStateOf(false) }
    val store = app.store
    val kinds = store.settings.notifications
    val items = store.notifications.items.filter { it.kind in kinds }.sortedByDescending { it.createdAt }
    val unread = items.filter { !it.read }
    Box {
        CfIconButton(
            { open = true },
            "Notifications",
            variant = CfButtonVariant.Ghost,
            badge = unread.size,
            badgeLabel = "${unread.size} unread",
        ) { AppIcon(R.drawable.ic_bell) }
        CfPopover(open, { open = false }, Modifier.widthIn(max = 400.dp)) {
            Column(verticalArrangement = Arrangement.spacedBy(CofobTheme.metrics.space3)) {
                Row(Modifier.fillMaxWidth(), Arrangement.SpaceBetween, Alignment.CenterVertically) {
                    CfHeading("Notifications", size = CfHeadingSize.Sm)
                    CfButton(
                        { store.markNotificationsRead(unread.mapTo(mutableSetOf()) { it.id }) },
                        variant = CfButtonVariant.Ghost,
                        size = CfSize.Sm,
                        enabled = unread.isNotEmpty(),
                    ) { Text("Mark all as read") }
                }
                Loaded("notifications", store.notifications) {
                    if (items.isEmpty()) {
                        CfEmptyState("No notifications")
                    } else {
                        NotificationList(items.take(COUNT)) {
                            open = false
                            app.navigator.open(it)
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun NotificationList(items: List<Notification>, onOpen: (Notification) -> Unit) {
    val format = LocalFormat.current
    CfList(
        items.map { item ->
            val time = format.ago(item.createdAt)
            CfListItem(item.id, item.title, if (item.read) time else "$time, unread") { onOpen(item) }
        },
        Modifier.heightIn(max = 400.dp),
    )
}
