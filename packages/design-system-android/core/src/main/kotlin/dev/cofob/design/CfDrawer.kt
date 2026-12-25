package dev.cofob.design

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.tween
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.gestures.animateTo
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.WindowInsetsSides
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.only
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawing
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.BottomSheetDefaults
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.SheetValue
import androidx.compose.material3.Surface
import androidx.compose.material3.rememberBottomSheetState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.input.key.Key
import androidx.compose.ui.input.key.KeyEventType
import androidx.compose.ui.input.key.key
import androidx.compose.ui.input.key.onKeyEvent
import androidx.compose.ui.input.key.type
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.platform.LocalWindowInfo
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.paneTitle
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import dev.cofob.design.tokens.CfConstants
import kotlinx.coroutines.launch

public enum class CfDrawerSide { Start, End, Top, Bottom }

/**
 * Panel from an edge of the screen. It is open while it is in the composition. At the bottom it is the sheet of
 * Material, which people can also close with a swipe.
 *
 * @param footer buttons at the end of the drawer.
 */
@Composable
public fun CfDrawer(
    onDismissRequest: () -> Unit,
    title: String,
    modifier: Modifier = Modifier,
    description: String? = null,
    side: CfDrawerSide = CfDrawerSide.Bottom,
    closeLabel: String = stringResource(R.string.cf_close_drawer),
    footer: (@Composable () -> Unit)? = null,
    content: @Composable ColumnScope.() -> Unit,
) {
    val panel: @Composable ColumnScope.(() -> Unit) -> Unit = { close ->
        val space = CofobTheme.metrics.space5
        SurfaceHeader(title, description, Modifier.padding(space)) { CloseButton(closeLabel, close) }
        HorizontalDivider(color = CofobTheme.colors.border)
        Column(
            Modifier
                .weight(1f, fill = side == CfDrawerSide.Start || side == CfDrawerSide.End)
                .verticalScroll(rememberScrollState())
                .padding(space),
            content = content,
        )
        footer?.let { SurfaceFooter(it) }
    }
    if (side == CfDrawerSide.Bottom) {
        BottomSheet(onDismissRequest, title, modifier, panel)
    } else {
        SidePanel(onDismissRequest, title, side, modifier, panel)
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun BottomSheet(
    onDismissRequest: () -> Unit,
    title: String,
    modifier: Modifier,
    content: @Composable ColumnScope.(() -> Unit) -> Unit,
) {
    val colors = CofobTheme.colors
    val cofob = CofobTheme.style == CfStyle.Cofob
    val radius = CofobTheme.metrics.radiusXl
    val scope = rememberCoroutineScope()
    val state = rememberBottomSheetState(SheetValue.Hidden, setOf(SheetValue.Hidden, SheetValue.Expanded))
    val hide: () -> Unit = {
        scope.launch { state.hide() }.invokeOnCompletion { onDismissRequest() }
    }
    ModalBottomSheet(
        onDismissRequest,
        modifier.semantics { paneTitle = title }.onKeyEvent {
            // The sheet of Material closes only with the back key.
            val closes = it.key == Key.Escape && it.type == KeyEventType.KeyDown
            if (closes) hide()
            closes
        },
        state,
        shape = if (cofob) RoundedCornerShape(topStart = radius, topEnd = radius) else BottomSheetDefaults.ExpandedShape,
        containerColor = colors.surfaceRaised,
        contentColor = colors.text,
        scrimColor = colors.overlay,
        dragHandle = { BottomSheetDefaults.DragHandle(color = colors.borderStrong) },
    ) {
        content { hide() }
    }
}

@Composable
private fun SidePanel(
    onDismissRequest: () -> Unit,
    title: String,
    side: CfDrawerSide,
    modifier: Modifier,
    content: @Composable ColumnScope.(() -> Unit) -> Unit,
) {
    val colors = CofobTheme.colors
    val shown = remember { Animatable(0f) }
    val scope = rememberCoroutineScope()
    val motion = tween<Float>(CfConstants.durationSlow, easing = CfConstants.easeEmphasized)
    LaunchedEffect(Unit) { shown.animateTo(1f, motion) }
    val close: () -> Unit = {
        scope.launch {
            shown.animateTo(0f, tween(CfConstants.durationNormal, easing = CfConstants.easeStandard))
            onDismissRequest()
        }
    }
    val properties = DialogProperties(
        usePlatformDefaultWidth = false,
        decorFitsSystemWindows = false,
        windowTitle = title,
        scrimAlpha = colors.overlay.alpha,
    )
    Dialog(close, properties) {
        DialogSystemBars()
        Box(Modifier.fillMaxSize().pointerInput(Unit) { detectTapGestures { close() } }) {
            val top = side == CfDrawerSide.Top
            val window = LocalWindowInfo.current.containerDpSize
            val cofob = CofobTheme.style == CfStyle.Cofob
            val corner = if (cofob) 0.dp else 16.dp
            val rtl = LocalLayoutDirection.current == LayoutDirection.Rtl
            Surface(
                modifier
                    .align(
                        when (side) {
                            CfDrawerSide.Start -> Alignment.CenterStart
                            CfDrawerSide.End -> Alignment.CenterEnd
                            else -> Alignment.TopCenter
                        },
                    )
                    .then(
                        if (top) {
                            Modifier.fillMaxWidth().heightIn(max = minOf(512.dp, window.height * 0.7f))
                        } else {
                            Modifier.fillMaxHeight().width(minOf(448.dp, window.width * 0.9f))
                        },
                    )
                    .graphicsLayer {
                        val hidden = 1 - shown.value
                        if (top) {
                            translationY = -size.height * hidden
                        } else {
                            val toLeft = (side == CfDrawerSide.Start) != rtl
                            translationX = size.width * hidden * (if (toLeft) -1 else 1)
                        }
                    }
                    // A tap on the panel does not close it.
                    .pointerInput(Unit) { detectTapGestures {} }
                    .semantics { paneTitle = title },
                shape = when (side) {
                    CfDrawerSide.Start -> RoundedCornerShape(topEnd = corner, bottomEnd = corner)
                    CfDrawerSide.End -> RoundedCornerShape(topStart = corner, bottomStart = corner)
                    else -> RoundedCornerShape(bottomStart = corner, bottomEnd = corner)
                },
                color = colors.surfaceRaised,
                contentColor = colors.text,
                border = if (cofob) BorderStroke(1.dp, colors.border) else null,
            ) {
                val sides = when (side) {
                    CfDrawerSide.Start -> WindowInsetsSides.Vertical + WindowInsetsSides.Start
                    CfDrawerSide.End -> WindowInsetsSides.Vertical + WindowInsetsSides.End
                    else -> WindowInsetsSides.Horizontal + WindowInsetsSides.Top
                }
                Column(Modifier.windowInsetsPadding(WindowInsets.safeDrawing.only(sides))) { content(close) }
            }
        }
    }
}
