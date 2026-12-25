package dev.cofob.design

import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.Stable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import kotlin.coroutines.resume
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.launch
import kotlinx.coroutines.suspendCancellableCoroutine
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock

/**
 * Asks before an action that people cannot undo. It is open while it is in the composition.
 *
 * @param onConfirm runs the action. While it runs, the dialog stays open and the button shows a spinner. After it, the
 * dialog closes with [onDismissRequest]. After an exception, it stays open and shows an
 * error.
 * @param formatError text of the error. Null is the default text.
 * @param tone [CfTone.Danger] for an action that removes something.
 * @param content details of the action.
 */
@Composable
public fun CfConfirmDialog(
    onDismissRequest: () -> Unit,
    onConfirm: suspend () -> Unit,
    title: String,
    modifier: Modifier = Modifier,
    description: String? = null,
    tone: CfTone = CfTone.Neutral,
    confirmLabel: String = stringResource(R.string.cf_confirm),
    cancelLabel: String = stringResource(R.string.cf_cancel),
    formatError: (Exception) -> String? = { null },
    content: (@Composable ColumnScope.() -> Unit)? = null,
) {
    val metrics = CofobTheme.metrics
    val defaultError = stringResource(R.string.cf_confirm_error)
    val scope = rememberCoroutineScope()
    var pending by remember { mutableStateOf(false) }
    var error by remember { mutableStateOf<String?>(null) }
    val close = { if (!pending) onDismissRequest() }
    val confirm: () -> Unit = {
        if (!pending) {
            scope.launch {
                pending = true
                error = null
                try {
                    onConfirm()
                    onDismissRequest()
                } catch (cancellation: CancellationException) {
                    throw cancellation
                } catch (@Suppress("TooGenericExceptionCaught") exception: Exception) {
                    error = formatError(exception) ?: defaultError
                } finally {
                    pending = false
                }
            }
        }
    }
    DialogSurface(close, title, modifier, CfSize.Sm) {
        Column(Modifier.weight(1f, fill = false).verticalScroll(rememberScrollState())) {
            SurfaceHeader(title, description, Modifier.padding(metrics.space5))
            content?.let {
                Column(Modifier.padding(start = metrics.space5, end = metrics.space5, bottom = metrics.space5), content = it)
            }
            error?.let {
                Text(
                    it,
                    Modifier
                        .semantics { liveRegion = LiveRegionMode.Assertive }
                        .padding(start = metrics.space5, end = metrics.space5, bottom = metrics.space5),
                    CofobTheme.colors.danger,
                )
            }
        }
        SurfaceFooter {
            CfButton(close, variant = CfButtonVariant.Secondary, enabled = !pending) { Text(cancelLabel) }
            val variant = if (tone == CfTone.Danger) CfButtonVariant.Danger else CfButtonVariant.Primary
            CfButton(confirm, variant = variant, loading = pending) { Text(confirmLabel) }
        }
    }
}

/**
 * Asks with a function: `if (confirm.ask("Discard the draft?")) discard()`. Show the dialog with [CfConfirmHost].
 */
@Stable
public class CfConfirmState {
    internal var question: Question? by mutableStateOf(null)
        private set
    private val mutex = Mutex()

    /** Shows the dialog. True after the confirmation. A second question waits for the first one. */
    public suspend fun ask(
        title: String,
        description: String? = null,
        tone: CfTone = CfTone.Neutral,
        confirmLabel: String? = null,
        cancelLabel: String? = null,
    ): Boolean = mutex.withLock {
        try {
            suspendCancellableCoroutine { answer ->
                question = Question(title, description, tone, confirmLabel, cancelLabel) {
                    if (answer.isActive) answer.resume(it)
                }
            }
        } finally {
            question = null
        }
    }

    internal class Question(
        val title: String,
        val description: String?,
        val tone: CfTone,
        val confirmLabel: String?,
        val cancelLabel: String?,
        val answer: (Boolean) -> Unit,
    )
}

/** The dialog of [state]. */
@Composable
public fun CfConfirmHost(state: CfConfirmState, modifier: Modifier = Modifier) {
    val question = state.question ?: return
    key(question) {
        CfConfirmDialog(
            onDismissRequest = { question.answer(false) },
            onConfirm = { question.answer(true) },
            title = question.title,
            modifier = modifier,
            description = question.description,
            tone = question.tone,
            confirmLabel = question.confirmLabel ?: stringResource(R.string.cf_confirm),
            cancelLabel = question.cancelLabel ?: stringResource(R.string.cf_cancel),
        )
    }
}
