package dev.cofob.design

import android.content.ClipData
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.size
import androidx.compose.material3.Icon
import androidx.compose.material3.LocalTextStyle
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.SideEffect
import androidx.compose.runtime.Stable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalClipboard
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.toClipEntry
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import kotlin.time.Duration
import kotlin.time.Duration.Companion.milliseconds
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

public enum class CfCopyState { Idle, Copied, Error }

/**
 * Button that copies [value].
 *
 * @param copyLabel text of the button.
 * @param copiedMessage text for screen readers after the copy.
 * @param copyResetAfter time until the button shows [copyLabel] again.
 */
@Composable
public fun CfCopyButton(
    value: String,
    modifier: Modifier = Modifier,
    variant: CfButtonVariant = CfButtonVariant.Secondary,
    size: CfSize = CfSize.Md,
    enabled: Boolean = true,
    iconOnly: Boolean = false,
    copyLabel: String = stringResource(R.string.cf_copy),
    copiedLabel: String = stringResource(R.string.cf_copied),
    copyErrorLabel: String = stringResource(R.string.cf_copy_error),
    copiedMessage: String = stringResource(R.string.cf_copied_message),
    copyErrorMessage: String = stringResource(R.string.cf_copy_error_message),
    copyResetAfter: Duration = 1800.milliseconds,
    onCopyStateChange: (CfCopyState) -> Unit = {},
) {
    val copier = rememberCopier(value, copyResetAfter, onCopyStateChange)
    val label = copier.pick(copyLabel, copiedLabel, copyErrorLabel)
    val named = modifier.copySemantics(copier, copiedMessage, copyErrorMessage)
    if (iconOnly) {
        val iconSize = when (size) {
            CfSize.Sm -> CfIconButtonSize.Sm
            CfSize.Md -> CfIconButtonSize.Md
            CfSize.Lg -> CfIconButtonSize.Lg
        }
        val tone = copier.pick(
            if (variant == CfButtonVariant.Ghost) CfTone.Accent else CfTone.Neutral,
            CfTone.Success,
            CfTone.Danger,
        )
        // A solid button keeps its colors.
        val solid = variant == CfButtonVariant.Primary || variant == CfButtonVariant.Danger
        CfIconButton(copier::copy, label, named, variant, if (solid) CfTone.Neutral else tone, iconSize, enabled) {
            CopyIcon(copier.state)
        }
    } else {
        CfButton(copier::copy, named, variant, size, enabled, leading = { TextSizedIcon { CopyIcon(copier.state) } }) {
            Text(label, color = copyColor(variant, copier.state))
        }
    }
}

@Composable
private fun copyColor(variant: CfButtonVariant, state: CfCopyState): Color {
    val plain = variant == CfButtonVariant.Secondary || variant == CfButtonVariant.Ghost
    return when {
        !plain || state == CfCopyState.Idle -> Color.Unspecified
        state == CfCopyState.Copied -> CofobTheme.colors.success
        else -> CofobTheme.colors.danger
    }
}

/** An icon as high as the text. */
@Composable
internal fun TextSizedIcon(content: @Composable () -> Unit) {
    val size = with(LocalDensity.current) { LocalTextStyle.current.fontSize.toDp() }
    Box(Modifier.size(size), propagateMinConstraints = true) { content() }
}

@Composable
internal fun CopyIcon(state: CfCopyState) {
    val icon = when (state) {
        CfCopyState.Idle -> CfIcons.Copy
        CfCopyState.Copied -> CfIcons.Check
        CfCopyState.Error -> CfIcons.CircleAlert
    }
    Icon(icon, contentDescription = null)
}

internal fun Modifier.copySemantics(copier: Copier, copied: String, error: String): Modifier = semantics {
    liveRegion = LiveRegionMode.Polite
    if (copier.state != CfCopyState.Idle) {
        stateDescription = if (copier.state == CfCopyState.Copied) copied else error
    }
}

/** Copies a value and remembers the result for a short time. */
@Stable
internal class Copier(private val scope: CoroutineScope) {
    var state by mutableStateOf(CfCopyState.Idle)
        private set
    lateinit var write: suspend () -> Unit
    lateinit var onStateChange: (CfCopyState) -> Unit
    var resetAfter = Duration.ZERO
    private var job: Job? = null

    fun copy() {
        job?.cancel()
        job = scope.launch {
            val copied = runCatching { write() }.onFailure { if (it is CancellationException) throw it }.isSuccess
            change(if (copied) CfCopyState.Copied else CfCopyState.Error)
            delay(resetAfter)
            change(CfCopyState.Idle)
        }
    }

    fun <T> pick(idle: T, copied: T, error: T): T = when (state) {
        CfCopyState.Idle -> idle
        CfCopyState.Copied -> copied
        CfCopyState.Error -> error
    }

    private fun change(next: CfCopyState) {
        state = next
        onStateChange(next)
    }
}

@Composable
internal fun rememberCopier(value: String, resetAfter: Duration, onStateChange: (CfCopyState) -> Unit): Copier {
    val clipboard = LocalClipboard.current
    val scope = rememberCoroutineScope()
    val copier = remember(scope) { Copier(scope) }
    SideEffect {
        copier.write = { clipboard.setClipEntry(ClipData.newPlainText(value, value).toClipEntry()) }
        copier.onStateChange = onStateChange
        copier.resetAfter = resetAfter
    }
    return copier
}
