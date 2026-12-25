package dev.cofob.design.gallery

import android.view.KeyEvent
import android.view.View
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.slideInHorizontally
import androidx.compose.animation.slideOutHorizontally
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.consumeWindowInsets
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Icon
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.listSaver
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.runtime.snapshots.SnapshotStateList
import androidx.compose.runtime.toMutableStateList
import androidx.compose.ui.Modifier
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.focus.focusTarget
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.platform.LocalWindowInfo
import androidx.compose.ui.semantics.paneTitle
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import androidx.navigation3.runtime.NavEntry
import androidx.navigation3.ui.NavDisplay
import dev.cofob.design.CfButton
import dev.cofob.design.CfButtonVariant
import dev.cofob.design.CfCommand
import dev.cofob.design.CfCommandGroup
import dev.cofob.design.CfCommandPalette
import dev.cofob.design.CfHeading
import dev.cofob.design.CfHeadingSize
import dev.cofob.design.CfIconButton
import dev.cofob.design.CfKbd
import dev.cofob.design.CfNavItem
import dev.cofob.design.CfNavbar
import dev.cofob.design.CfPopover
import dev.cofob.design.CfSidebarGroup
import dev.cofob.design.CfSidebarScaffold
import dev.cofob.design.CfSize
import dev.cofob.design.CofobTheme
import dev.cofob.design.tokens.CfConstants

/** The names of the open pages. The back gesture goes to the page before. */
class Navigator(val stack: SnapshotStateList<String>, private val onOpen: (String) -> Unit) {
    val current: String get() = stack.last()

    /** The next page takes the keyboard focus. The links beside the page keep it. */
    var focusesPage = false
        private set

    /** Each page is in the list one time, so it keeps one position. */
    fun open(name: String, focus: Boolean = true) {
        if (name == current) return
        focusesPage = focus
        stack.remove(name)
        stack.add(name)
        onOpen(name)
    }

    fun back() {
        focusesPage = true
        if (stack.size > 1) stack.removeAt(stack.lastIndex)
        onOpen(current)
    }
}

/**
 * @param name a page of the documentation, a component, or a page of examples.
 * @return the name of the page in the app, or null if there is no such page.
 */
fun findPage(docs: Docs?, name: String?): String? = when {
    name == null -> null
    docs == null -> pages.find { it.title == name }?.title
    else -> docs.documents.find { it.name == name }?.name
        ?: docs.component(name)?.name
        ?: docs.components.find { it.page == name }?.name
}

/**
 * The documentation, the components, the search, and the theme.
 *
 * @param docs without it, the app has only the examples.
 * @param first the page to open.
 * @param onOpen gets the name of each page that opens.
 */
@Composable
fun Gallery(docs: Docs?, first: String?, theme: ThemeChoice, onOpen: (String) -> Unit = {}) {
    val stack = rememberSaveable(saver = listSaver({ it.toList() }, { it.toMutableStateList() })) {
        val start = if (docs == null) pages.first().title else Document.Start.name
        mutableStateListOf(*setOf(start, findPage(docs, first) ?: start).toTypedArray())
    }
    val navigator = remember(stack) { Navigator(stack, onOpen) }
    val title = docs?.title ?: "cofob design system"
    CfSidebarScaffold(
        sidebarGroups(docs, navigator),
        label = "Pages",
        header = { CfHeading(title, level = 1, size = CfHeadingSize.Sm) },
    ) { openMenu ->
        Scaffold(topBar = { Bar(docs, navigator, theme, title, openMenu) }) { insets ->
            val slides = openMenu != null
            NavDisplay(
                backStack = stack,
                Modifier
                    .consumeWindowInsets(PaddingValues(top = insets.calculateTopPadding()))
                    .padding(top = insets.calculateTopPadding()),
                onBack = navigator::back,
                transitionSpec = {
                    if (slides) slideInHorizontally { it } togetherWith slideOutHorizontally { -it / 4 } else fadeIn() togetherWith fadeOut()
                },
                popTransitionSpec = {
                    if (slides) slideInHorizontally { -it / 4 } togetherWith slideOutHorizontally { it } else fadeIn() togetherWith fadeOut()
                },
                predictivePopTransitionSpec = {
                    if (slides) slideInHorizontally { -it / 4 } togetherWith slideOutHorizontally { it } else fadeIn() togetherWith fadeOut()
                },
            ) { name ->
                NavEntry(name) { PageFrame(docs, name, navigator, Modifier.padding(bottom = insets.calculateBottomPadding())) }
            }
        }
    }
}

private fun sidebarGroups(docs: Docs?, navigator: Navigator): List<CfSidebarGroup> {
    val link = { name: String -> CfNavItem(name, name == navigator.current) { navigator.open(name, focus = false) } }
    if (docs == null) return listOf(CfSidebarGroup("Examples", pages.map { link(it.title) }))
    val components = docs.groups.map { group ->
        CfSidebarGroup(group.title, group.components.filter { it.available }.map { link(it.name) }, group.title, collapsible = true)
    }
    return listOf(CfSidebarGroup("Documentation", docs.documents.map { link(it.name) })) + components
}

@Composable
private fun PageFrame(docs: Docs?, name: String, navigator: Navigator, modifier: Modifier) {
    val metrics = CofobTheme.metrics
    val focus = remember { FocusRequester() }
    LaunchedEffect(Unit) { if (navigator.focusesPage) focus.requestFocus() }
    Column(
        Modifier
            .fillMaxSize()
            .background(CofobTheme.colors.canvas)
            .semantics { paneTitle = name }
            .focusRequester(focus)
            .focusTarget()
            .imePadding()
            .verticalScroll(rememberScrollState())
            .then(modifier)
            .padding(metrics.space4)
            .widthIn(max = CfConstants.contentDefault),
        verticalArrangement = Arrangement.spacedBy(metrics.space6),
    ) {
        if (docs == null) Text("Run \"npm run docs:native\" and build the gallery again to see the documentation.")
        CfHeading(if (docs != null && name == Document.Start.name) docs.title else name, level = 1, size = CfHeadingSize.Xl)
        val component = docs?.component(name)
        when {
            docs == null -> PageContent(pages.first { it.title == name })
            component != null -> ComponentPage(docs, component, navigator::open)
            else -> DocumentPage(docs, Document.valueOf(name), navigator::open)
        }
    }
}

@Composable
private fun Bar(docs: Docs?, navigator: Navigator, theme: ThemeChoice, title: String, openMenu: (() -> Unit)?) {
    var searching by rememberSaveable { mutableStateOf(false) }
    OnShortcut(KeyEvent.KEYCODE_K, KeyEvent.META_CTRL_ON) { searching = true }
    CfNavbar(
        title = {
            if (openMenu != null) {
                Text(title, maxLines = 1)
            } else {
                CfButton(
                    onClick = { searching = true },
                    variant = CfButtonVariant.Secondary,
                    size = CfSize.Sm,
                    leading = { Icon(Icons.Search, contentDescription = null, Modifier.size(CofobTheme.metrics.icon4)) },
                    trailing = { CfKbd("Ctrl", "K") },
                ) { Text("Search") }
            }
        },
        navigation = {
            openMenu?.let {
                CfIconButton(it, "Pages", variant = CfButtonVariant.Ghost) { Icon(Icons.Menu, contentDescription = null) }
            }
        },
        actions = {
            if (openMenu != null) {
                CfIconButton({ searching = true }, "Search", variant = CfButtonVariant.Ghost) { Icon(Icons.Search, contentDescription = null) }
            }
            if (LocalWindowInfo.current.containerDpSize.width >= 1400.dp) ThemeControls(theme, compact = true) else ThemeButton(theme)
        },
    )
    if (searching) {
        CfCommandPalette(
            onDismissRequest = { searching = false },
            onSelect = { navigator.open(it.id) },
            groups = remember(docs) { searchGroups(docs) },
            label = "Search",
            placeholder = "Search pages",
            emptyLabel = "No pages found",
            closeLabel = "Close search",
        )
    }
}

@Composable
private fun ThemeButton(theme: ThemeChoice) {
    var open by rememberSaveable { mutableStateOf(false) }
    Box {
        CfIconButton({ open = true }, "Theme", variant = CfButtonVariant.Ghost) { Icon(Icons.Palette, contentDescription = null) }
        CfPopover(open, { open = false }) { ThemeControls(theme, compact = false) }
    }
}

/** The search finds a page by its name and its description, also the components that Android does not have. */
fun searchGroups(docs: Docs?): List<CfCommandGroup> {
    if (docs == null) return listOf(CfCommandGroup("Examples", "Examples", pages.map { CfCommand(it.title, it.title) }))
    val command = { component: Docs.Component ->
        CfCommand(component.name, component.name, component.description.joinToString("") { it.text })
    }
    val components = docs.groups.map { group ->
        CfCommandGroup(group.title, group.title, group.components.filter { it.available }.map(command))
    }
    return listOf(CfCommandGroup("Documentation", "Documentation", docs.documents.map { CfCommand(it.name, it.name) })) +
        components +
        CfCommandGroup("Missing", "Not available on Android", docs.components.filterNot { it.available }.map(command))
}

/** Works also when nothing in the app has the focus. */
@Composable
private fun OnShortcut(key: Int, modifiers: Int, action: () -> Unit) {
    val view = LocalView.current
    DisposableEffect(view) {
        val listener = View.OnUnhandledKeyEventListener { _, event ->
            val matches = event.keyCode == key && event.hasModifiers(modifiers)
            if (matches && event.action == KeyEvent.ACTION_DOWN) action()
            matches
        }
        view.addOnUnhandledKeyEventListener(listener)
        onDispose { view.removeOnUnhandledKeyEventListener(listener) }
    }
}
