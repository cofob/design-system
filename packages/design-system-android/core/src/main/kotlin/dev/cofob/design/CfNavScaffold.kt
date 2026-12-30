package dev.cofob.design

import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.WindowInsetsSides
import androidx.compose.foundation.layout.consumeWindowInsets
import androidx.compose.foundation.layout.isImeVisible
import androidx.compose.foundation.layout.only
import androidx.compose.foundation.layout.safeDrawing
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.Badge
import androidx.compose.material3.BadgedBox
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.NavigationItemColors
import androidx.compose.material3.Scaffold
import androidx.compose.material3.ShortNavigationBar
import androidx.compose.material3.ShortNavigationBarDefaults
import androidx.compose.material3.ShortNavigationBarItem
import androidx.compose.material3.ShortNavigationBarItemDefaults
import androidx.compose.material3.Text
import androidx.compose.material3.VerticalDivider
import androidx.compose.material3.WideNavigationRail
import androidx.compose.material3.WideNavigationRailDefaults
import androidx.compose.material3.WideNavigationRailItem
import androidx.compose.material3.WideNavigationRailItemDefaults
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.paneTitle
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import dev.cofob.design.tokens.CfConstants

/**
 * A place in the app, for [CfNavScaffold], [CfSidebar], and [CfTabNav].
 *
 * @param badge a short text after the label, for example a number of messages.
 */
@Immutable
public class CfNavItem(
    public val label: String,
    public val selected: Boolean = false,
    public val icon: (@Composable () -> Unit)? = null,
    public val badge: String? = null,
    public val onClick: () -> Unit,
)

/** The main action of an app, for [CfNavScaffold]. */
@Immutable
public class CfNavAction(public val label: String, public val icon: @Composable () -> Unit, public val onClick: () -> Unit)

/**
 * The three to five main places of an app: a bar at the bottom of a phone, and a rail at the side from 600 dp. The bar
 * goes away while the keyboard is open.
 *
 * @param items each one needs an icon.
 * @param action a button in the middle of the bar, and at the top of the rail.
 */
@Composable
public fun CfNavScaffold(
    items: List<CfNavItem>,
    modifier: Modifier = Modifier,
    topBar: @Composable () -> Unit = {},
    label: String = stringResource(R.string.cf_navigation),
    action: CfNavAction? = null,
    content: @Composable (PaddingValues) -> Unit,
) {
    BoxWithConstraints(modifier) {
        val rail = maxWidth >= 600.dp
        Row {
            if (rail) NavRail(items, action, Modifier.semantics { paneTitle = label })
            val used = WindowInsets.safeDrawing.only(WindowInsetsSides.Start)
            Scaffold(
                Modifier.weight(1f).then(if (rail) Modifier.consumeWindowInsets(used) else Modifier),
                topBar,
                bottomBar = { if (!rail && !WindowInsets.isImeVisible) NavBar(items, action, Modifier.semantics { paneTitle = label }) },
                content = content,
            )
        }
    }
}

@Composable
private fun NavBar(items: List<CfNavItem>, action: CfNavAction?, modifier: Modifier) {
    val colors = CofobTheme.colors
    val cofob = CofobTheme.style == CfStyle.Cofob
    Column(modifier) {
        if (cofob) HorizontalDivider(color = colors.border)
        ShortNavigationBar(containerColor = if (cofob) colors.surfaceRaised else ShortNavigationBarDefaults.containerColor) {
            items.forEachIndexed { index, item ->
                if (action != null && index == items.size / 2) Box(contentAlignment = Alignment.Center) { NavButton(action) }
                ShortNavigationBarItem(
                    selected = item.selected,
                    onClick = item.onClick,
                    icon = { NavIcon(item) },
                    label = { NavLabel(item) },
                    colors = if (cofob) navColors(ShortNavigationBarItemDefaults.colors()) else ShortNavigationBarItemDefaults.colors(),
                )
            }
        }
    }
}

@Composable
private fun NavButton(action: CfNavAction) {
    val colors = CofobTheme.colors
    val interactionSource = remember { MutableInteractionSource() }
    val pressed by interactionSource.collectIsPressedAsState()
    val scale by animateFloatAsState(if (pressed) 0.88f else 1f, CofobTheme.motion.spatialFast(), label = "scale")
    Box(
        Modifier
            .size(48.dp)
            .graphicsLayer {
                scaleX = scale
                scaleY = scale
            }
            .focusRing(interactionSource, 24.dp)
            .clip(CircleShape)
            .background(colors.accent)
            .clickable(interactionSource, clickIndication(), role = Role.Button, onClick = action.onClick)
            .semantics { contentDescription = action.label },
        Alignment.Center,
    ) { CompositionLocalProvider(LocalContentColor provides colors.accentContrast) { IconBox(24.dp, action.icon) } }
}

@Composable
private fun NavRail(items: List<CfNavItem>, action: CfNavAction?, modifier: Modifier) {
    val colors = CofobTheme.colors
    val cofob = CofobTheme.style == CfStyle.Cofob
    Row(modifier) {
        WideNavigationRail(
            colors = if (cofob) {
                WideNavigationRailDefaults.colors(containerColor = colors.canvas)
            } else {
                WideNavigationRailDefaults.colors()
            },
            header = action?.let { { Box(Modifier.width(96.dp), Alignment.Center) { NavButton(it) } } },
        ) {
            items.forEach { item ->
                WideNavigationRailItem(
                    selected = item.selected,
                    onClick = item.onClick,
                    icon = { NavIcon(item) },
                    label = { NavLabel(item) },
                    railExpanded = false,
                    colors = if (cofob) navColors(WideNavigationRailItemDefaults.colors()) else WideNavigationRailItemDefaults.colors(),
                )
            }
        }
        if (cofob) VerticalDivider(color = colors.border)
    }
}

@Composable
private fun navColors(base: NavigationItemColors): NavigationItemColors {
    val colors = CofobTheme.colors
    return base.copy(
        selectedIconColor = colors.accent,
        selectedTextColorTopIconPosition = colors.accent,
        selectedTextColorStartIconPosition = colors.accent,
        selectedIndicatorColor = colors.accentSoft,
        unselectedIconColor = colors.textMuted,
        unselectedTextColor = colors.textMuted,
    )
}

@Composable
private fun NavIcon(item: CfNavItem) {
    BadgedBox(badge = { item.badge?.let { Badge { Text(it) } } }) {
        IconBox(CofobTheme.metrics.icon6) { item.icon?.invoke() }
    }
}

@Composable
private fun NavLabel(item: CfNavItem) {
    Text(
        item.label,
        fontWeight = if (item.selected) CfConstants.fontWeightSemibold else null,
        overflow = TextOverflow.Ellipsis,
        maxLines = 1,
    )
}
