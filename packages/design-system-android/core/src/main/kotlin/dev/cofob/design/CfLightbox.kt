package dev.cofob.design

import androidx.compose.animation.core.animate
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.focusable
import androidx.compose.foundation.gestures.awaitEachGesture
import androidx.compose.foundation.gestures.awaitFirstDown
import androidx.compose.foundation.gestures.calculateCentroid
import androidx.compose.foundation.gestures.calculatePan
import androidx.compose.foundation.gestures.calculateZoom
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.foundation.pager.HorizontalPager
import androidx.compose.foundation.pager.rememberPagerState
import androidx.compose.material3.Icon
import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.Stable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableStateMapOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.setValue
import androidx.compose.runtime.snapshotFlow
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clipToBounds
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.geometry.center
import androidx.compose.ui.geometry.isSpecified
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.graphics.painter.Painter
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.input.key.Key
import androidx.compose.ui.input.key.KeyEventType
import androidx.compose.ui.input.key.key
import androidx.compose.ui.input.key.onKeyEvent
import androidx.compose.ui.input.key.type
import androidx.compose.ui.input.pointer.PointerInputScope
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.input.pointer.positionChanged
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.CustomAccessibilityAction
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.customActions
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.coerceIn
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.toSize
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import kotlinx.coroutines.flow.drop
import kotlinx.coroutines.launch

/**
 * Image of a [CfLightbox].
 *
 * @param image creates the painter. Only the visible image is loaded.
 */
@Immutable
public class CfLightboxImage(
    public val contentDescription: String?,
    public val caption: String? = null,
    public val image: @Composable () -> Painter,
)

/** Texts of a [CfLightbox]. */
@Immutable
public class CfLightboxLabels(
    public val viewer: String,
    public val close: String,
    public val previous: String,
    public val next: String,
)

@Composable
public fun cfLightboxLabels(
    viewer: String = stringResource(R.string.cf_image_viewer),
    close: String = stringResource(R.string.cf_close),
    previous: String = stringResource(R.string.cf_previous_image),
    next: String = stringResource(R.string.cf_next_image),
): CfLightboxLabels = CfLightboxLabels(viewer, close, previous, next)

/**
 * Images on the full screen. A swipe or an arrow key shows the next image, and two fingers, a double tap, or the keys
 * + and - change the size. The back gesture closes it.
 *
 * @param index the open image. Null shows nothing.
 * @param onIndexChange receives the new image, or null when the user closes the viewer.
 */
@Composable
public fun CfLightbox(
    images: List<CfLightboxImage>,
    index: Int?,
    onIndexChange: (Int?) -> Unit,
    labels: CfLightboxLabels = cfLightboxLabels(),
) {
    if (index == null || index !in images.indices) return
    val properties = DialogProperties(
        usePlatformDefaultWidth = false,
        decorFitsSystemWindows = false,
        windowTitle = labels.viewer,
        scrimAlpha = 0f,
    )
    Dialog({ onIndexChange(null) }, properties) {
        DialogSystemBars()
        CompositionLocalProvider(LocalContentColor provides CofobTheme.colors.text) {
            Viewer(images, index, onIndexChange, labels)
        }
    }
}

@Composable
private fun Viewer(images: List<CfLightboxImage>, index: Int, onIndexChange: (Int?) -> Unit, labels: CfLightboxLabels) {
    val colors = CofobTheme.colors
    val metrics = CofobTheme.metrics
    val pager = rememberPagerState(index) { images.size }
    val zooms = remember { mutableStateMapOf<Int, ZoomState>() }
    val scope = rememberCoroutineScope()
    val focus = remember { FocusRequester() }
    val change by rememberUpdatedState(onIndexChange)
    LaunchedEffect(index) { if (pager.settledPage != index) pager.animateScrollToPage(index) }
    LaunchedEffect(pager) {
        snapshotFlow { pager.settledPage }.drop(1).collect { page ->
            // An image is not large when the user comes back to it.
            zooms.forEach { (other, zoom) -> if (other != page) zoom.reset() }
            change(page)
        }
    }
    LaunchedEffect(Unit) { focus.requestFocus() }
    val move = { step: Int ->
        val target = pager.currentPage + step
        if (target in images.indices) scope.launch { pager.animateScrollToPage(target) }
        Unit
    }
    val current = pager.currentPage
    val rtl = LocalLayoutDirection.current == LayoutDirection.Rtl
    Column(
        Modifier
            .fillMaxSize()
            .background(colors.canvas)
            .safeDrawingPadding()
            .padding(metrics.space3)
            .onKeyEvent { event ->
                if (event.type != KeyEventType.KeyDown) return@onKeyEvent false
                val zoom = zooms[current]
                when (event.key) {
                    Key.DirectionLeft -> move(if (rtl) 1 else -1)
                    Key.DirectionRight -> move(if (rtl) -1 else 1)
                    Key.Plus, Key.Equals, Key.NumPadAdd -> zoom?.zoomBy(KEY_ZOOM)
                    Key.Minus, Key.NumPadSubtract -> zoom?.zoomBy(1 / KEY_ZOOM)
                    Key.Zero -> zoom?.reset()
                    else -> return@onKeyEvent false
                }
                true
            }
            .focusRequester(focus)
            .focusable(),
        Arrangement.spacedBy(metrics.space3),
    ) {
        CfIconButton({ onIndexChange(null) }, labels.close, Modifier.align(Alignment.End), CfButtonVariant.Ghost) {
            Icon(CfIcons.X, contentDescription = null)
        }
        HorizontalPager(
            pager,
            Modifier.weight(1f).fillMaxWidth(),
            userScrollEnabled = zooms[current]?.isZoomed != true,
        ) { page ->
            ZoomableImage(images[page], zooms.getOrPut(page) { ZoomState() })
        }
        Row(
            Modifier.fillMaxWidth(),
            Arrangement.spacedBy(metrics.space3),
            Alignment.CenterVertically,
        ) {
            PageButton(CfIcons.ChevronLeft, labels.previous, images.size > 1, current > 0) { move(-1) }
            Column(Modifier.weight(1f).semantics { liveRegion = LiveRegionMode.Polite }, horizontalAlignment = Alignment.CenterHorizontally) {
                images[current].caption?.let { Text(it, textAlign = TextAlign.Center) }
                if (images.size > 1) {
                    Text(
                        "${current + 1} / ${images.size}",
                        color = colors.textMuted,
                        style = cfTextStyle(metrics.fontSm.small).copy(fontFeatureSettings = "tnum"),
                    )
                }
            }
            PageButton(CfIcons.ChevronRight, labels.next, images.size > 1, current < images.lastIndex) { move(1) }
        }
    }
}

@Composable
private fun PageButton(icon: ImageVector, label: String, visible: Boolean, enabled: Boolean, onClick: () -> Unit) {
    if (visible) CfIconButton(onClick, label, enabled = enabled) { Icon(icon, contentDescription = null) }
}

@Composable
private fun ZoomableImage(image: CfLightboxImage, zoom: ZoomState) {
    val scope = rememberCoroutineScope()
    val zoomIn = stringResource(R.string.cf_zoom_in)
    val zoomOut = stringResource(R.string.cf_zoom_out)
    Box(
        Modifier
            .fillMaxSize()
            .clipToBounds()
            .onSizeChanged { zoom.size = it.toSize() }
            .pointerInput(zoom) {
                detectTapGestures(onDoubleTap = { scope.launch { zoom.toggle(it) } })
            }
            .pointerInput(zoom) { detectZoom(zoom) },
        Alignment.Center,
    ) {
        Image(
            image.image(),
            image.contentDescription,
            Modifier
                .fillMaxSize()
                .graphicsLayer {
                    scaleX = zoom.scale
                    scaleY = zoom.scale
                    translationX = zoom.offset.x
                    translationY = zoom.offset.y
                }
                .semantics {
                    customActions = listOf(
                        CustomAccessibilityAction(zoomIn) { true.also { zoom.zoomBy(KEY_ZOOM) } },
                        CustomAccessibilityAction(zoomOut) { true.also { zoom.zoomBy(1 / KEY_ZOOM) } },
                    )
                },
            contentScale = ContentScale.Fit,
        )
    }
}

/** Two fingers change the size. One finger moves a large image, and otherwise the pager gets the gesture. */
private suspend fun PointerInputScope.detectZoom(zoom: ZoomState) = awaitEachGesture {
    awaitFirstDown(requireUnconsumed = false)
    do {
        val event = awaitPointerEvent()
        val pressed = event.changes.count { it.pressed }
        if (pressed > 1 || zoom.isZoomed) {
            val center = event.calculateCentroid(useCurrent = false)
            if (center.isSpecified) zoom.transform(center, event.calculateZoom(), event.calculatePan())
            event.changes.forEach { if (it.positionChanged()) it.consume() }
        }
    } while (event.changes.any { it.pressed })
}

/** Size and position of an image. The offset is from the center. */
@Stable
internal class ZoomState {
    var size = Size.Zero
    var scale by mutableFloatStateOf(1f)
        private set
    var offset by mutableStateOf(Offset.Zero)
        private set
    val isZoomed get() = scale > 1.01f

    /** Changes the size, and [center] stays at its place. */
    fun transform(center: Offset, zoom: Float, pan: Offset) {
        val next = (scale * zoom).coerceIn(1f, MAX_ZOOM)
        val fromCenter = center - size.center
        val moved = fromCenter - (fromCenter - offset) * (next / scale) + pan
        scale = next
        // The edges of the image do not come into the screen.
        val limit = size * ((next - 1) / 2)
        offset = Offset(moved.x.coerceIn(-limit.width, limit.width), moved.y.coerceIn(-limit.height, limit.height))
    }

    fun zoomBy(factor: Float) = transform(size.center, factor, Offset.Zero)

    fun reset() {
        scale = 1f
        offset = Offset.Zero
    }

    suspend fun toggle(center: Offset) {
        val target = if (isZoomed) 1f else DOUBLE_TAP_ZOOM
        animate(scale, target) { value, _ -> transform(center, value / scale, Offset.Zero) }
    }
}

private const val MAX_ZOOM = 6f
private const val DOUBLE_TAP_ZOOM = 2.5f
private const val KEY_ZOOM = 1.5f
