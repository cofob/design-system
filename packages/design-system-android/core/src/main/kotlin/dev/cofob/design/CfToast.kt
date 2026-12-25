package dev.cofob.design

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.Snackbar
import androidx.compose.material3.SnackbarDefaults
import androidx.compose.material3.SnackbarDuration
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.SnackbarVisuals
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.Stable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalAccessibilityManager
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.onClick
import androidx.compose.ui.unit.dp
import dev.cofob.design.tokens.CfConstants
import kotlin.time.Duration
import kotlin.time.Duration.Companion.seconds
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

/** Button in a toast. A click closes the toast. */
@Immutable
public class CfToastAction(public val label: String, public val onClick: () -> Unit)

/**
 * A message of a [CfToastState]. Change its properties to update it.
 *
 * @property pending shows a spinner. The toast stays until this is false.
 * @property duration time on the screen, or null to stay until people close it.
 */
@Stable
public class CfToast internal constructor(
    title: String,
    description: String?,
    tone: CfTone,
    duration: Duration?,
    pending: Boolean,
    public val action: CfToastAction?,
) {
    public var title: String by mutableStateOf(title)
    public var description: String? by mutableStateOf(description)
    public var tone: CfTone by mutableStateOf(tone)
    public var duration: Duration? by mutableStateOf(duration)
    public var pending: Boolean by mutableStateOf(pending)
    internal var job: Job? = null

    /** Closes the toast, or removes it if it still waits. */
    public fun dismiss() {
        job?.cancel()
    }

    internal val visuals = Visuals()

    /** The host keeps the time itself, because an update changes it. */
    internal inner class Visuals : SnackbarVisuals {
        val toast = this@CfToast
        override val message get() = title
        override val actionLabel get() = action?.label
        override val withDismissAction = true
        override val duration = SnackbarDuration.Indefinite
    }
}

/** Shows short messages in a [CfToastHost], one after the other. */
@Stable
public class CfToastState internal constructor(
    private val scope: CoroutineScope,
    private val defaultDuration: Duration,
) {
    internal val host = SnackbarHostState()

    public fun show(
        title: String,
        description: String? = null,
        tone: CfTone = CfTone.Neutral,
        action: CfToastAction? = null,
        duration: Duration? = defaultDuration,
        pending: Boolean = false,
    ): CfToast {
        val toast = CfToast(title, description, tone, duration, pending, action)
        toast.job = scope.launch { host.showSnackbar(toast.visuals) }
        return toast
    }

    /** Shows a toast while [task] runs, and then its result. Null after an exception. */
    public suspend fun <T : Any> track(
        pending: String,
        success: (T) -> String,
        error: (Exception) -> String,
        task: suspend () -> T,
    ): T? {
        val toast = show(pending, pending = true)
        return try {
            task().also {
                toast.title = success(it)
                toast.tone = CfTone.Success
            }
        } catch (cancellation: CancellationException) {
            toast.dismiss()
            throw cancellation
        } catch (@Suppress("TooGenericExceptionCaught") exception: Exception) {
            toast.title = error(exception)
            toast.tone = CfTone.Danger
            null
        } finally {
            toast.pending = false
        }
    }
}

/** @param defaultDuration time on the screen. People can make it longer in the settings of the system. */
@Composable
public fun rememberCfToastState(defaultDuration: Duration = 5.seconds): CfToastState {
    val scope = rememberCoroutineScope()
    return remember(scope, defaultDuration) { CfToastState(scope, defaultDuration) }
}

/**
 * The place for the toasts of [state], for example the `snackbarHost` of a `Scaffold`. Screen readers announce each
 * toast.
 */
@Composable
public fun CfToastHost(
    state: CfToastState,
    modifier: Modifier = Modifier,
    closeLabel: String = stringResource(R.string.cf_close_toast),
) {
    SnackbarHost(state.host, modifier) { data ->
        val toast = (data.visuals as CfToast.Visuals).toast
        val accessibility = LocalAccessibilityManager.current
        LaunchedEffect(toast, toast.pending, toast.duration) {
            val duration = toast.duration?.inWholeMilliseconds
            if (toast.pending || duration == null) return@LaunchedEffect
            delay(accessibility?.calculateRecommendedTimeoutMillis(duration, containsText = true, containsControls = true) ?: duration)
            toast.dismiss()
        }
        if (CofobTheme.style == CfStyle.Cofob) CofobToast(toast, closeLabel) else SystemToast(toast, closeLabel)
    }
}

@Composable
private fun CofobToast(toast: CfToast, closeLabel: String) {
    val colors = CofobTheme.colors
    val metrics = CofobTheme.metrics
    val shape = RoundedCornerShape(metrics.radiusLg)
    val border = if (toast.tone == CfTone.Neutral) colors.border else toneBorder(toast.tone)
    Row(
        Modifier
            .padding(metrics.space4)
            .widthIn(max = 384.dp)
            .fillMaxWidth()
            .shadows(shadowMd(), shape)
            .background(colors.surfaceRaised, shape)
            .border(1.dp, border, shape)
            .padding(metrics.space4),
        Arrangement.spacedBy(metrics.space4),
    ) {
        Column(Modifier.weight(1f)) {
            ToastText(toast)
            toast.action?.let { action ->
                CfButton(
                    onClick = {
                        action.onClick()
                        toast.dismiss()
                    },
                    // The text of the button is in line with the title.
                    modifier = Modifier.offset(x = -metrics.space3).padding(top = metrics.space2),
                    variant = CfButtonVariant.Ghost,
                    size = CfSize.Sm,
                ) { Text(action.label, color = colors.accent, fontWeight = CfConstants.fontWeightSemibold) }
            }
        }
        val target = Modifier.outsideTarget(metrics.controlHeightXs)
        CfIconButton(toast::dismiss, closeLabel, target, CfButtonVariant.Ghost, size = CfIconButtonSize.Xs) {
            Icon(CfIcons.X, contentDescription = null, tint = colors.textMuted)
        }
    }
}

@Composable
private fun ToastText(toast: CfToast) {
    val colors = CofobTheme.colors
    val metrics = CofobTheme.metrics
    val cofob = CofobTheme.style == CfStyle.Cofob
    Row(
        horizontalArrangement = Arrangement.spacedBy(metrics.space2),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        if (toast.pending) CfSpinner(Modifier.clearAndSetSemantics {}, CfSize.Sm)
        Text(
            toast.title,
            color = if (cofob) colors.textStrong else Color.Unspecified,
            fontWeight = CfConstants.fontWeightSemibold,
        )
    }
    toast.description?.let {
        val color = if (cofob) colors.textMuted else Color.Unspecified
        Text(it, color = color, style = cfTextStyle(metrics.fontSm.small))
    }
}

@Composable
private fun SystemToast(toast: CfToast, closeLabel: String) {
    val colors = CofobTheme.colors
    Snackbar(
        Modifier.padding(12.dp),
        action = toast.action?.let { action ->
            {
                TextButton(
                    onClick = {
                        action.onClick()
                        toast.dismiss()
                    },
                    colors = ButtonDefaults.textButtonColors(contentColor = SnackbarDefaults.actionColor),
                ) { Text(action.label) }
            }
        },
        dismissAction = {
            IconButton(toast::dismiss) { Icon(CfIcons.X, closeLabel, Modifier.size(20.dp), colors.textInverse) }
        },
    ) {
        Column { ToastText(toast) }
    }
}
