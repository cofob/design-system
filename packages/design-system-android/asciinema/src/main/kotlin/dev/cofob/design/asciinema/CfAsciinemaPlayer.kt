package dev.cofob.design.asciinema

import android.util.AndroidRuntimeException
import android.view.View
import android.widget.FrameLayout
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Composable
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.luminance
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import androidx.compose.ui.viewinterop.AndroidView
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import dev.cofob.design.CfAlert
import dev.cofob.design.CfLink
import dev.cofob.design.CfTone
import dev.cofob.design.CofobTheme
import kotlinx.coroutines.CancellationException

/** Texts of a [CfAsciinemaPlayer]. */
@Immutable
public class CfAsciinemaPlayerLabels(
    public val loadingTitle: String,
    public val errorTitle: String,
    public val fallbackLink: String,
)

@Composable
public fun cfAsciinemaPlayerLabels(
    loadingTitle: String = stringResource(R.string.cf_asciinema_loading),
    errorTitle: String = stringResource(R.string.cf_asciinema_error),
    fallbackLink: String = stringResource(R.string.cf_asciinema_open),
): CfAsciinemaPlayerLabels = CfAsciinemaPlayerLabels(loadingTitle, errorTitle, fallbackLink)

/**
 * Plays a recording of a terminal. It shows the web player in a web view with files of this module. The web view has no
 * access to the network and to files, and it opens no links. It needs Android System WebView 111 or newer and shows the
 * error on older versions.
 *
 * @param label name for screen readers.
 * @param onFallbackClick opens the recording in another way. Shows a link while the player loads and after an error.
 */
@Composable
public fun CfAsciinemaPlayer(
    state: CfAsciinemaPlayerState,
    modifier: Modifier = Modifier,
    options: CfAsciinemaOptions = CfAsciinemaOptions(),
    label: String = stringResource(R.string.cf_asciinema_loading),
    onFallbackClick: (() -> Unit)? = null,
    labels: CfAsciinemaPlayerLabels = cfAsciinemaPlayerLabels(),
) {
    val colors = CofobTheme.colors
    val shape = RoundedCornerShape(CofobTheme.metrics.radiusLg)
    var recording by remember(state) { mutableStateOf<String?>(null) }
    LaunchedEffect(state) {
        try {
            recording = state.load()
        } catch (e: CancellationException) {
            throw e
        } catch (_: Exception) {
            state.fail()
        }
    }
    Box(modifier.fillMaxWidth()) {
        val status = state.status
        if (status != CfAsciinemaPlayerStatus.Ready) {
            val failed = status == CfAsciinemaPlayerStatus.Failed
            CfAlert(
                title = if (failed) labels.errorTitle else labels.loadingTitle,
                tone = if (failed) CfTone.Warning else CfTone.Info,
            ) { onFallbackClick?.let { CfLink(labels.fallbackLink, it) } }
        }
        recording?.takeIf { status != CfAsciinemaPlayerStatus.Failed }?.let {
            val frame = Modifier.clip(shape).background(colors.canvas).border(1.dp, colors.border, shape).height(state.height.dp)
            // The page measures itself before it is visible.
            PageView(state, it, options, label, if (status == CfAsciinemaPlayerStatus.Ready) frame else Modifier.height(0.dp))
        }
    }
}

@Composable
private fun PageView(state: CfAsciinemaPlayerState, recording: String, options: CfAsciinemaOptions, label: String, modifier: Modifier) {
    val style = PageStyle(
        dark = CofobTheme.colors.canvas.luminance() < 0.5f,
        density = CofobTheme.density,
    )
    var fullscreen by remember { mutableStateOf<Fullscreen?>(null) }
    key(state, options, label) {
        AndroidView(
            factory = { context ->
                // The parent is only for the case that the device has no web view.
                FrameLayout(context).apply {
                    try {
                        addView(Page(context, state, recording, startMessage(label, options, style)) { fullscreen = it })
                    } catch (_: AndroidRuntimeException) {
                        state.fail()
                    }
                }
            },
            modifier.fillMaxWidth(),
            onRelease = { state.page?.destroy() },
            update = { state.page?.setStyle(style) },
        )
    }
    fullscreen?.let { FullscreenDialog(it) }
}

/** The view that the web view gives for the full screen. */
internal class Fullscreen(val view: View, val onClose: () -> Unit)

@Composable
private fun FullscreenDialog(fullscreen: Fullscreen) {
    Dialog(fullscreen.onClose, DialogProperties(usePlatformDefaultWidth = false, decorFitsSystemWindows = false)) {
        AndroidView({ fullscreen.view }, Modifier.fillMaxSize().background(CofobTheme.colors.canvas).safeDrawingPadding())
    }
}
