package dev.cofob.design

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.wrapContentSize
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.AlertDialogDefaults
import androidx.compose.material3.BasicAlertDialog
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.LocalMinimumInteractiveComponentSize
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.RectangleShape
import androidx.compose.ui.layout.layout
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.platform.LocalWindowInfo
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.paneTitle
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.isUnspecified
import androidx.compose.ui.window.DialogProperties
import androidx.compose.ui.window.DialogWindowProvider
import androidx.core.view.WindowCompat
import dev.cofob.design.tokens.CfConstants

/**
 * Window for one task or message above the app. It is open while it is in the composition:
 *
 * ```
 * if (open) CfDialog({ open = false }, title = "Rename project") { … }
 * ```
 *
 * To ask before an action, use [CfConfirmDialog]. For content next to the page, use [CfDrawer].
 *
 * @param onDismissRequest closes the dialog after the close button, the back gesture, or a tap next to the dialog.
 * @param fullScreenOnPhone fills a narrow screen, for long content.
 * @param footer buttons at the end of the dialog.
 */
@Composable
public fun CfDialog(
    onDismissRequest: () -> Unit,
    title: String,
    modifier: Modifier = Modifier,
    description: String? = null,
    size: CfSize = CfSize.Md,
    fullScreenOnPhone: Boolean = false,
    closeLabel: String = stringResource(R.string.cf_close_dialog),
    footer: (@Composable () -> Unit)? = null,
    content: @Composable ColumnScope.() -> Unit,
) {
    val space = CofobTheme.metrics.space5
    DialogSurface(onDismissRequest, title, modifier, size, fullScreenOnPhone) {
        SurfaceHeader(title, description, Modifier.padding(space)) { CloseButton(closeLabel, onDismissRequest) }
        Column(
            Modifier
                .weight(1f, fill = fullScreenOnPhone && isNarrow())
                .verticalScroll(rememberScrollState())
                .padding(space),
            content = content,
        )
        footer?.let { SurfaceFooter(it) }
    }
}

@Composable
internal fun isNarrow(): Boolean = LocalWindowInfo.current.containerDpSize.width < 640.dp

/** The dialog of Material with the surface of the current style. */
@Composable
internal fun DialogSurface(
    onDismissRequest: () -> Unit,
    title: String,
    modifier: Modifier,
    size: CfSize,
    fullScreenOnPhone: Boolean = false,
    content: @Composable ColumnScope.() -> Unit,
) {
    val colors = CofobTheme.colors
    val cofob = CofobTheme.style == CfStyle.Cofob
    val window = LocalWindowInfo.current.containerDpSize
    val fullScreen = fullScreenOnPhone && isNarrow()
    val width = when (size) {
        CfSize.Sm -> 416.dp
        CfSize.Md -> 576.dp
        CfSize.Lg -> 896.dp
    }
    val shape = when {
        fullScreen -> RectangleShape
        cofob -> RoundedCornerShape(CofobTheme.metrics.radiusXl)
        else -> AlertDialogDefaults.shape
    }
    BasicAlertDialog(
        onDismissRequest,
        modifier
            .then(
                if (fullScreen) {
                    Modifier.fillMaxSize()
                } else {
                    Modifier
                        .width(minOf(width, window.width - 32.dp))
                        .heightIn(max = minOf(768.dp, window.height - 32.dp))
                },
            )
            .semantics { paneTitle = title },
        DialogProperties(
            usePlatformDefaultWidth = false,
            decorFitsSystemWindows = !fullScreen,
            windowTitle = title,
            scrimAlpha = colors.overlay.alpha,
        ),
    ) {
        if (fullScreen) DialogSystemBars()
        Surface(
            shape = shape,
            color = if (cofob) colors.surfaceRaised else AlertDialogDefaults.containerColor,
            contentColor = colors.text,
            border = if (cofob && !fullScreen) BorderStroke(1.dp, colors.border) else null,
        ) {
            Column(if (fullScreen) Modifier.safeDrawingPadding() else Modifier, content = content)
        }
    }
}

/** Dark or light icons in the status bar over a dialog that fills the screen. */
@Composable
internal fun DialogSystemBars() {
    val view = LocalView.current
    val dark = LocalCfDark.current
    LaunchedEffect(view, dark) {
        val window = (view.parent as? DialogWindowProvider)?.window ?: return@LaunchedEffect
        WindowCompat.getInsetsController(window, view).isAppearanceLightStatusBars = !dark
    }
}

/** The title and the description of a dialog or a drawer. */
@Composable
internal fun SurfaceHeader(
    title: String,
    description: String?,
    modifier: Modifier = Modifier,
    action: (@Composable () -> Unit)? = null,
) {
    val colors = CofobTheme.colors
    val metrics = CofobTheme.metrics
    Row(modifier.fillMaxWidth(), Arrangement.spacedBy(metrics.space4)) {
        Column(Modifier.weight(1f), Arrangement.spacedBy(metrics.space1)) {
            Text(
                title,
                Modifier.semantics { heading() },
                colors.textStrong,
                style = cfTextStyle(metrics.fontXl.small, CfConstants.fontWeightSemibold),
            )
            description?.let { Text(it, color = colors.textMuted) }
        }
        action?.invoke()
    }
}

/** The touch target of a small control goes over the space around it, so that the control is in line with the text. */
@Composable
internal fun Modifier.outsideTarget(height: Dp, square: Boolean = true): Modifier {
    val target = LocalMinimumInteractiveComponentSize.current
    if (target.isUnspecified || target <= height) return this
    // The size is fixed, because the layout below has a too small intrinsic size.
    if (square) return size(height).wrapContentSize(unbounded = true)
    return layout { measurable, constraints ->
        val placeable = measurable.measure(constraints)
        val extra = ((target - height) / 2).roundToPx()
        layout(placeable.width, placeable.height - 2 * extra) { placeable.place(0, -extra) }
    }
}

@Composable
internal fun CloseButton(label: String, onClick: () -> Unit) {
    val target = Modifier.outsideTarget(CofobTheme.metrics.controlHeightSm)
    CfIconButton(onClick, label, target, CfButtonVariant.Ghost, size = CfIconButtonSize.Sm) {
        Icon(CfIcons.X, contentDescription = null, tint = CofobTheme.colors.textMuted)
    }
}

/** The buttons of a dialog or a drawer. */
@Composable
internal fun SurfaceFooter(content: @Composable () -> Unit) {
    val metrics = CofobTheme.metrics
    if (CofobTheme.style == CfStyle.Cofob) HorizontalDivider(color = CofobTheme.colors.border)
    FlowRow(
        Modifier.fillMaxWidth().padding(metrics.space5),
        Arrangement.spacedBy(metrics.space2, Alignment.End),
        Arrangement.spacedBy(metrics.space2),
    ) { content() }
}
