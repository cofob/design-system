package dev.cofob.design

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.hoverable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsFocusedAsState
import androidx.compose.foundation.interaction.collectIsHoveredAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxScope
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Icon
import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.Text
import androidx.compose.material3.minimumInteractiveComponentSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.focus.onFocusChanged
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.painter.Painter
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.input.InputMode
import androidx.compose.ui.input.key.Key
import androidx.compose.ui.input.key.KeyEvent
import androidx.compose.ui.input.key.KeyEventType
import androidx.compose.ui.input.key.isAltPressed
import androidx.compose.ui.input.key.isCtrlPressed
import androidx.compose.ui.input.key.isMetaPressed
import androidx.compose.ui.input.key.key
import androidx.compose.ui.input.key.onKeyEvent
import androidx.compose.ui.input.key.type
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalAccessibilityManager
import androidx.compose.ui.platform.LocalInputModeManager
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import androidx.compose.ui.window.DialogWindowProvider
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import dev.cofob.design.tokens.CfConstants
import kotlin.time.Duration
import kotlin.time.Duration.Companion.seconds
import kotlinx.coroutines.delay

/** Names of the parts of a [CfVideoPlayer] for screen readers, and the visible text after an error. */
@Immutable
public class CfVideoPlayerLabels(
    public val play: String,
    public val pause: String,
    public val timeline: String,
    public val mute: String,
    public val unmute: String,
    public val volume: String,
    public val fullscreen: String,
    public val exitFullscreen: String,
    public val error: String,
)

@Composable
public fun cfVideoPlayerLabels(
    play: String = stringResource(R.string.cf_play_video),
    pause: String = stringResource(R.string.cf_pause_video),
    timeline: String = stringResource(R.string.cf_playback_position),
    mute: String = stringResource(R.string.cf_mute_video),
    unmute: String = stringResource(R.string.cf_unmute_video),
    volume: String = stringResource(R.string.cf_volume),
    fullscreen: String = stringResource(R.string.cf_fullscreen),
    exitFullscreen: String = stringResource(R.string.cf_exit_fullscreen),
    error: String = stringResource(R.string.cf_video_error),
): CfVideoPlayerLabels = CfVideoPlayerLabels(play, pause, timeline, mute, unmute, volume, fullscreen, exitFullscreen, error)

/**
 * A video with controls. A tap shows and hides them. Keys: Space or K plays, the arrows change the position and the volume,
 * M mutes, and F fills the screen.
 *
 * @param label name of the video for screen readers.
 * @param caption text below the video.
 * @param aspectRatio width divided by height.
 * @param durationHint the length until the player knows it.
 * @param poster picture before the video starts.
 */
@Composable
public fun CfVideoPlayer(
    player: CfMediaPlayer,
    label: String,
    modifier: Modifier = Modifier,
    caption: String? = null,
    aspectRatio: Float = 16f / 9f,
    enabled: Boolean = true,
    durationHint: Duration = Duration.ZERO,
    poster: Painter? = null,
    labels: CfVideoPlayerLabels = cfVideoPlayerLabels(),
) {
    val colors = CofobTheme.colors
    val metrics = CofobTheme.metrics
    val playback = rememberPlayback(player, durationHint)
    var fullscreen by rememberSaveable { mutableStateOf(false) }
    val video: @Composable (Modifier) -> Unit = {
        VideoFrame(playback, label, it, enabled, poster, fullscreen, labels) { fullscreen = !fullscreen }
    }
    Column(modifier.fillMaxWidth(), Arrangement.spacedBy(metrics.space2)) {
        val shape = RoundedCornerShape(metrics.radiusLg)
        Box(Modifier.fillMaxWidth().aspectRatio(aspectRatio).clip(shape).background(Color.Black).border(1.dp, colors.border, shape)) {
            if (!fullscreen) video(Modifier.matchParentSize())
        }
        caption?.let { Text(it, color = colors.textMuted, style = cfTextStyle(metrics.fontSm.small)) }
    }
    if (fullscreen) {
        Dialog({ fullscreen = false }, DialogProperties(usePlatformDefaultWidth = false, decorFitsSystemWindows = false)) {
            HideSystemBars()
            video(Modifier.fillMaxSize().background(Color.Black))
        }
    }
}

@Composable
private fun HideSystemBars() {
    val view = LocalView.current
    LaunchedEffect(view) {
        val window = (view.parent as? DialogWindowProvider)?.window ?: return@LaunchedEffect
        val bars = WindowCompat.getInsetsController(window, view)
        bars.systemBarsBehavior = WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
        bars.hide(WindowInsetsCompat.Type.systemBars())
    }
}

@Composable
private fun VideoFrame(
    playback: Playback,
    label: String,
    modifier: Modifier,
    enabled: Boolean,
    poster: Painter?,
    fullscreen: Boolean,
    labels: CfVideoPlayerLabels,
    onFullscreen: () -> Unit,
) {
    val metrics = CofobTheme.metrics
    val player = playback.player
    var started by remember(player) { mutableStateOf(player.playing || player.position > Duration.ZERO) }
    if ((player.playing || player.failed) && !started) started = true
    var controls by remember { mutableStateOf(true) }
    var used by remember { mutableIntStateOf(0) }
    var focused by remember { mutableStateOf(false) }
    val hover = remember { MutableInteractionSource() }
    val hovered by hover.collectIsHoveredAsState()
    val accessibility = LocalAccessibilityManager.current
    LaunchedEffect(player.playing, controls, used, focused, hovered) {
        if (!player.playing || !controls || focused || hovered) return@LaunchedEffect
        // Screen readers and some settings need more time.
        val time = accessibility?.calculateRecommendedTimeoutMillis(CONTROLS_TIME, containsControls = true) ?: CONTROLS_TIME
        delay(time)
        controls = false
    }
    val inputMode = LocalInputModeManager.current
    CompositionLocalProvider(LocalLayoutDirection provides LayoutDirection.Ltr) {
        Box(
            modifier
                .hoverable(hover)
                .onFocusChanged { focused = it.hasFocus && inputMode.inputMode == InputMode.Keyboard }
                .onKeyEvent { enabled && playback.onKey(it, onFullscreen) }
                .semantics { contentDescription = label },
        ) {
            player.Picture(Modifier.matchParentSize())
            if (!started && poster != null) {
                Image(poster, contentDescription = null, Modifier.matchParentSize(), contentScale = ContentScale.Fit)
            }
            if (started) {
                val show = { controls = !controls }
                Box(Modifier.matchParentSize().pointerInput(Unit) { detectTapGestures { show() } })
            } else {
                StartButton(labels.play, enabled) { player.play() }
            }
            val bar = controls || hovered || focused || !player.playing
            VideoText(player.subtitles, Modifier.align(Alignment.BottomCenter).padding(bottom = if (started && bar) 64.dp else metrics.space3))
            if (player.failed) {
                VideoText(labels.error, Modifier.align(Alignment.Center).semantics { liveRegion = LiveRegionMode.Polite })
            }
            if (started && bar) {
                Controls(playback, enabled, fullscreen, labels, onFullscreen, Modifier.align(Alignment.BottomCenter)) { used++ }
            }
        }
    }
}

private const val CONTROLS_TIME = 3000L

private fun Playback.onKey(event: KeyEvent, onFullscreen: () -> Unit): Boolean {
    if (event.type != KeyEventType.KeyDown || event.isCtrlPressed || event.isAltPressed || event.isMetaPressed) return false
    when (event.key) {
        Key.Spacebar, Key.K, Key.MediaPlayPause -> toggle()
        Key.DirectionLeft -> seekBy((-5).seconds)
        Key.DirectionRight -> seekBy(5.seconds)
        Key.DirectionUp -> changeVolumeBy(0.1f)
        Key.DirectionDown -> changeVolumeBy(-0.1f)
        Key.M -> toggleMute()
        Key.F -> onFullscreen()
        else -> return false
    }
    return true
}

@Composable
private fun BoxScope.StartButton(label: String, enabled: Boolean, onClick: () -> Unit) {
    val metrics = CofobTheme.metrics
    val interactionSource = remember { MutableInteractionSource() }
    val highlighted = interactionSource.isHighlighted()
    val focused by interactionSource.collectIsFocusedAsState()
    Box(
        Modifier
            .matchParentSize()
            .border(if (focused) 3.dp else 0.dp, if (focused) CofobTheme.colors.focus else Color.Transparent, RoundedCornerShape(metrics.radiusLg))
            .clickable(interactionSource, indication = null, enabled, role = Role.Button, onClick = onClick)
            .semantics { contentDescription = label }
            .alpha(if (enabled) 1f else 0.55f),
        Alignment.Center,
    ) {
        val color = if (highlighted) CofobTheme.colors.accent else Color.White
        Canvas(Modifier.size(52.dp * metrics.densityScale, 60.dp * metrics.densityScale)) {
            fun triangle(shift: Float) = Path().apply {
                moveTo(size.width * 0.08f, shift)
                lineTo(size.width, size.height / 2 + shift)
                lineTo(size.width * 0.08f, size.height + shift)
                close()
            }
            // Visible on a light poster.
            drawPath(triangle(2.dp.toPx()), Color.Black.copy(alpha = 0.4f))
            drawPath(triangle(0f), color)
        }
    }
}

@Composable
private fun VideoText(text: String, modifier: Modifier) {
    if (text.isEmpty()) return
    val metrics = CofobTheme.metrics
    Text(
        text,
        modifier
            .padding(horizontal = metrics.space4)
            .background(Color.Black.copy(alpha = 0.75f), RoundedCornerShape(metrics.radiusSm))
            .padding(metrics.space2, metrics.space1),
        Color.White,
        textAlign = TextAlign.Center,
        style = cfTextStyle(metrics.fontMd.small),
    )
}

@Composable
private fun Controls(
    playback: Playback,
    enabled: Boolean,
    fullscreen: Boolean,
    labels: CfVideoPlayerLabels,
    onFullscreen: () -> Unit,
    modifier: Modifier,
    onUse: () -> Unit,
) {
    val colors = CofobTheme.colors
    val metrics = CofobTheme.metrics
    val dark = LocalCfDark.current
    val shape = RoundedCornerShape(metrics.radiusLg)
    val background = if (dark) colors.surfaceRaised.copy(alpha = 0.92f) else colors.surfaceInverse.copy(alpha = 0.88f)
    val content = if (dark) colors.text else colors.textInverse
    val player = playback.player
    CompositionLocalProvider(LocalContentColor provides content) {
        BoxWithConstraints(modifier.then(if (fullscreen) Modifier.safeDrawingPadding() else Modifier).padding(metrics.space1)) {
            val wide = maxWidth >= 416.dp
            Row(
                Modifier
                    .fillMaxWidth()
                    .background(background, shape)
                    .border(1.dp, if (dark) colors.border else colors.textInverse.copy(alpha = 0.18f), shape),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                VideoButton(if (player.playing) CfIcons.Pause else CfIcons.Play, if (player.playing) labels.pause else labels.play, enabled) {
                    playback.toggle()
                    onUse()
                }
                Text(
                    "${formatTime(playback.position)} / ${formatTime(playback.duration)}",
                    Modifier.padding(end = metrics.space2).clearAndSetSemantics {},
                    maxLines = 1,
                    style = timeStyle().copy(fontWeight = CfConstants.fontWeightSemibold),
                )
                val rest = content.copy(alpha = 0.38f)
                MediaSlider(
                    playback.progress,
                    {
                        playback.seek(it)
                        onUse()
                    },
                    labels.timeline,
                    playback.timeText(),
                    Modifier.weight(1f),
                    enabled,
                    rest,
                )
                VideoButton(if (playback.muted) CfIcons.VolumeX else CfIcons.Volume2, if (playback.muted) labels.unmute else labels.mute, enabled) {
                    playback.toggleMute()
                    onUse()
                }
                if (wide) {
                    MediaSlider(
                        player.volume,
                        {
                            playback.changeVolume(it)
                            onUse()
                        },
                        labels.volume,
                        formatPercent(player.volume),
                        Modifier.width(80.dp),
                        enabled,
                        rest,
                    )
                }
                VideoButton(
                    if (fullscreen) CfIcons.Minimize else CfIcons.Maximize,
                    if (fullscreen) labels.exitFullscreen else labels.fullscreen,
                    enabled,
                    onFullscreen,
                )
            }
        }
    }
}

@Composable
private fun VideoButton(icon: ImageVector, label: String, enabled: Boolean, onClick: () -> Unit) {
    val metrics = CofobTheme.metrics
    val interactionSource = remember { MutableInteractionSource() }
    val content = LocalContentColor.current
    Box(
        Modifier
            .clickable(interactionSource, clickIndication(), enabled, role = Role.Button, onClick = onClick)
            .semantics { contentDescription = label }
            .minimumInteractiveComponentSize()
            .focusRing(interactionSource, metrics.radiusMd)
            .alpha(if (enabled) 1f else 0.55f)
            .background(
                if (interactionSource.isHighlighted()) content.copy(alpha = 0.12f) else Color.Transparent,
                RoundedCornerShape(metrics.radiusMd),
            )
            .size(metrics.controlHeightSm),
        Alignment.Center,
    ) { Icon(icon, contentDescription = null, Modifier.size(metrics.icon4)) }
}
