package dev.cofob.examples.admin.shell

import android.view.KeyEvent
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.consumeWindowInsets
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.padding
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.movableContentOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalWindowInfo
import androidx.compose.ui.unit.dp
import androidx.navigation3.runtime.NavKey
import androidx.navigation3.runtime.entryProvider
import androidx.navigation3.ui.NavDisplay
import dev.cofob.design.CfConfirmHost
import dev.cofob.design.CfHeading
import dev.cofob.design.CfHeadingSize
import dev.cofob.design.CfNavItem
import dev.cofob.design.CfNavScaffold
import dev.cofob.design.CfSidebarGroup
import dev.cofob.design.CfSidebarScaffold
import dev.cofob.design.CfToastHost
import dev.cofob.design.CofobTheme
import dev.cofob.design.rememberCfToastState
import dev.cofob.examples.admin.AccountKey
import dev.cofob.examples.admin.App
import dev.cofob.examples.admin.AppDialog
import dev.cofob.examples.admin.BackupsKey
import dev.cofob.examples.admin.DeploymentKey
import dev.cofob.examples.admin.MainActivity
import dev.cofob.examples.admin.MembersKey
import dev.cofob.examples.admin.OverviewKey
import dev.cofob.examples.admin.R
import dev.cofob.examples.admin.ServiceKey
import dev.cofob.examples.admin.ServicesKey
import dev.cofob.examples.admin.SingleKeys
import dev.cofob.examples.admin.commandsShortcut
import dev.cofob.examples.admin.components.AppIcon
import dev.cofob.examples.admin.data.ServiceStatus
import dev.cofob.examples.admin.data.label
import dev.cofob.examples.admin.pages.AccountPage
import dev.cofob.examples.admin.pages.OverviewPage
import dev.cofob.examples.admin.pages.backups.BackupsPage
import dev.cofob.examples.admin.pages.backups.ImportDrawer
import dev.cofob.examples.admin.pages.members.InviteDialog
import dev.cofob.examples.admin.pages.members.MembersPage
import dev.cofob.examples.admin.pages.service.DeploymentPage
import dev.cofob.examples.admin.pages.service.ServicePage
import dev.cofob.examples.admin.pages.services.AddServiceDialog
import dev.cofob.examples.admin.pages.services.ServicesPage
import dev.cofob.examples.admin.rememberNavigator
import dev.cofob.examples.admin.store.Store

/** The navigation around the pages: a bar on a phone, a rail on a small tablet, and a sidebar in a wide window. */
@Composable
fun Shell(store: Store, activity: MainActivity) {
    val navigator = rememberNavigator()
    val toasts = rememberCfToastState()
    val app = remember(store, navigator) { App(store, navigator) }
    val wide = LocalWindowInfo.current.containerDpSize.width >= 1000.dp
    // Keeps the state of the pages when the window gets a different width.
    val pages = remember(app) { movableContentOf { Pages(app) } }

    LaunchedEffect(store, toasts) { for (message in store.messages) toasts.message() }
    Shortcuts(app, activity)

    Box(Modifier.fillMaxSize().background(CofobTheme.colors.canvas).imePadding()) {
        if (wide) {
            CfSidebarScaffold(sidebarGroups(app), header = { CfHeading("Berth", level = 1, size = CfHeadingSize.Sm) }) { pages() }
        } else {
            CfNavScaffold(mainPages(app)) { padding ->
                val bottom = PaddingValues(bottom = padding.calculateBottomPadding())
                Box(Modifier.padding(bottom).consumeWindowInsets(bottom)) { pages() }
            }
        }
        CfToastHost(toasts, Modifier.align(Alignment.BottomCenter))
    }
    Dialogs(app)
    CfConfirmHost(app.confirm)
}

@Composable
private fun Pages(app: App) = NavDisplay(
    backStack = app.navigator.backStack,
    onBack = app.navigator::back,
    transitionSpec = { fadeIn() togetherWith fadeOut() },
    popTransitionSpec = { fadeIn() togetherWith fadeOut() },
    predictivePopTransitionSpec = { fadeIn() togetherWith fadeOut() },
    entryProvider = entryProvider {
        entry<OverviewKey> { OverviewPage(app) }
        entry<ServicesKey> { ServicesPage(app, it) }
        entry<ServiceKey> { ServicePage(app, it) }
        entry<DeploymentKey> { DeploymentPage(app, it) }
        entry<BackupsKey> { BackupsPage(app, it) }
        entry<MembersKey> { MembersPage(app, it) }
        entry<AccountKey> { AccountPage(app) }
    },
)

private fun item(app: App, label: String, icon: Int, page: NavKey, selected: Boolean, badge: Int? = null) = CfNavItem(
    label,
    selected,
    { AppIcon(icon) },
    badge?.takeIf { it > 0 }?.toString(),
) { app.navigator.show(page) }

private fun NavKey.isServices() = this is ServicesKey || this is ServiceKey || this is DeploymentKey

/** The bar has no numbers, because there a number means something new. */
private fun mainPages(app: App): List<CfNavItem> {
    val page = app.navigator.current
    return listOf(
        item(app, "Overview", R.drawable.ic_gauge, OverviewKey, page == OverviewKey),
        item(app, "Services", R.drawable.ic_server, ServicesKey(), page.isServices()),
        item(app, "Backups", R.drawable.ic_database_backup, BackupsKey(), page is BackupsKey),
        item(app, "Members", R.drawable.ic_users_round, MembersKey(), page is MembersKey),
        item(app, "Account", R.drawable.ic_user_round, AccountKey, page == AccountKey),
    )
}

private fun sidebarGroups(app: App): List<CfSidebarGroup> {
    val store = app.store
    val page = app.navigator.current
    val failed = store.services.items.filter { it.status == ServiceStatus.Failed }.sortedBy { it.id }
    return listOfNotNull(
        CfSidebarGroup(
            "platform",
            listOf(
                item(app, "Overview", R.drawable.ic_gauge, OverviewKey, page == OverviewKey),
                item(app, "Services", R.drawable.ic_server, ServicesKey(), page.isServices(), store.services.items.size),
                item(app, "Backups", R.drawable.ic_database_backup, BackupsKey(), page is BackupsKey, store.backups.items.size),
            ),
            "Platform",
        ),
        CfSidebarGroup(
            "failed",
            failed.map { item(app, it.id, R.drawable.ic_triangle_alert, ServiceKey(it.id), selected = false) },
            "Failed services",
            collapsible = true,
        ).takeIf { failed.isNotEmpty() },
        CfSidebarGroup(
            "team",
            listOf(
                item(app, "Members", R.drawable.ic_users_round, MembersKey(), page is MembersKey && !page.access, store.members.items.size),
                item(app, "Access", R.drawable.ic_key_round, MembersKey(access = true), page is MembersKey && page.access),
                item(app, "Account", R.drawable.ic_user_round, AccountKey, page == AccountKey),
            ),
            "Team",
        ),
    )
}

@Composable
private fun Dialogs(app: App) {
    val close = { app.navigator.dialog = null }
    when (app.navigator.dialog) {
        AppDialog.AddService -> AddServiceDialog(app, close)
        AppDialog.InviteMembers -> InviteDialog(app, close)
        AppDialog.ImportBackup -> ImportDrawer(app, close)
        AppDialog.Commands -> Commands(app, close)
        AppDialog.Shortcuts -> ShortcutsDialog(close)
        null -> Unit
    }
}

@Composable
private fun Shortcuts(app: App, activity: MainActivity) {
    val navigator = app.navigator
    val singleKeysOn by rememberUpdatedState(app.store.settings.singleKeyShortcuts)
    DisposableEffect(app, activity) {
        val singleKeys = SingleKeys(
            onPage = navigator::show,
            onHelp = { navigator.dialog = AppDialog.Shortcuts },
            onSearch = { app.onSearch?.invoke() != null },
        )
        activity.onShortcut = { event ->
            commandsShortcut.matches(event).also {
                if (it && event.action == KeyEvent.ACTION_DOWN) navigator.dialog = AppDialog.Commands
            }
        }
        activity.onSingleKey = { singleKeysOn && singleKeys.handle(it) }
        onDispose {
            activity.onShortcut = { false }
            activity.onSingleKey = { false }
        }
    }
}
