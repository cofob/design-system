package dev.cofob.examples.admin.pages.service

import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts.CreateDocument
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.text.input.TextFieldState
import androidx.compose.foundation.text.input.rememberTextFieldState
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.compose.LocalLifecycleOwner
import androidx.lifecycle.repeatOnLifecycle
import dev.cofob.design.CfAlert
import dev.cofob.design.CfEmptyState
import dev.cofob.design.CfIconButton
import dev.cofob.design.CfLog
import dev.cofob.design.CfLogLine
import dev.cofob.design.CfOption
import dev.cofob.design.CfToggleGroup
import dev.cofob.design.CfTone
import dev.cofob.design.CofobTheme
import dev.cofob.examples.admin.App
import dev.cofob.examples.admin.LocalFormat
import dev.cofob.examples.admin.PageSearch
import dev.cofob.examples.admin.R
import dev.cofob.examples.admin.components.AppIcon
import dev.cofob.examples.admin.components.Loaded
import dev.cofob.examples.admin.components.MutedText
import dev.cofob.examples.admin.components.Stack
import dev.cofob.examples.admin.data.LogLevel
import dev.cofob.examples.admin.data.LogLine
import dev.cofob.examples.admin.data.Service
import dev.cofob.examples.admin.data.label
import dev.cofob.examples.admin.server.ApiError
import dev.cofob.examples.admin.store.Resource
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import java.io.IOException
import java.time.Instant

private const val INTERVAL = 1200L
private const val MAX_LINES = 600

/** The last lines of a log. */
private class LogState(private val app: App, private val serviceId: String) {
    var lines by mutableStateOf<List<LogLine>?>(null)
        private set
    var error by mutableStateOf<String?>(null)
        private set

    /** Loads only the new lines at each request and keeps the last ones. */
    suspend fun follow() {
        while (true) {
            try {
                val added = app.store.loadLog(serviceId, lines?.lastOrNull()?.id)
                lines = (lines.orEmpty() + added).takeLast(MAX_LINES)
                error = null
            } catch (failure: ApiError) {
                error = failure.message
            }
            delay(INTERVAL)
        }
    }
}

@Composable
fun Logs(app: App, service: Service, modifier: Modifier) {
    val state = remember(service.id) { LogState(app, service.id) }
    val query = rememberTextFieldState()
    var paused by rememberSaveable { mutableStateOf(false) }
    var levels by rememberSaveable { mutableStateOf(LogLevel.entries.toSet() - LogLevel.Debug) }
    val lifecycle = LocalLifecycleOwner.current
    LaunchedEffect(state, paused, lifecycle) {
        // Without an open screen, nobody reads the lines.
        if (!paused) lifecycle.repeatOnLifecycle(Lifecycle.State.STARTED) { state.follow() }
    }

    val all = state.lines
    if (all == null) return Loaded("log", Resource<List<LogLine>>(loading = true, error = state.error), onRetry = {}) {}
    if (all.isEmpty()) return CfEmptyState("No lines", description = "${service.id} is ${service.status.label}.")

    val search = query.text.trim().toString()
    val lines = all.filter { it.level in levels && it.text.contains(search, ignoreCase = true) }
    LogBar(app, query, levels, { levels = it }, paused, { paused = !paused }, rememberSaveAction(app, service.id, lines))
    state.error?.let { CfAlert(title = "No new lines", tone = CfTone.Danger) { Text("$it The next request starts in a moment.") } }
    val format = LocalFormat.current
    CfLog(
        lines.map { CfLogLine(it.id, it.text, Instant.ofEpochMilli(it.time), it.level.label) },
        "Log of ${service.id}",
        modifier.fillMaxWidth(),
        search,
        format.zone,
        format.locale,
    )
    MutedText("${lines.size} of ${all.size} lines${if (paused) ", paused" else ""}")
}

@Composable
private fun LogBar(
    app: App,
    query: TextFieldState,
    levels: Set<LogLevel>,
    onLevelsChange: (Set<LogLevel>) -> Unit,
    paused: Boolean,
    onPause: () -> Unit,
    save: () -> Unit,
) = BoxWithConstraints {
    val gap = CofobTheme.metrics.space2
    val search = @Composable { modifier: Modifier -> PageSearch(app, query, modifier) }
    val levelButtons = @Composable {
        CfToggleGroup(LogLevel.entries.map { CfOption(it, it.label) }, levels, onLevelsChange, "Levels", multiple = true)
    }
    val actions = @Composable {
        CfIconButton(onPause, if (paused) "Continue" else "Pause") { AppIcon(if (paused) R.drawable.ic_play else R.drawable.ic_pause) }
        CfIconButton(save, "Save the log") { AppIcon(R.drawable.ic_download) }
    }
    if (maxWidth >= 720.dp) {
        Row(horizontalArrangement = Arrangement.spacedBy(gap), verticalAlignment = Alignment.Bottom) {
            search(Modifier.weight(1f))
            levelButtons()
            actions()
        }
    } else {
        Stack(gap = gap) {
            Row(horizontalArrangement = Arrangement.spacedBy(gap), verticalAlignment = Alignment.Bottom) {
                search(Modifier.weight(1f))
                actions()
            }
            levelButtons()
        }
    }
}

/** Asks for a file and writes the visible lines into it. */
@Composable
private fun rememberSaveAction(app: App, serviceId: String, lines: List<LogLine>): () -> Unit {
    val resolver = LocalContext.current.contentResolver
    val scope = rememberCoroutineScope()
    val current by rememberUpdatedState(lines)
    val launcher = rememberLauncherForActivityResult(CreateDocument("text/plain")) { uri ->
        if (uri == null) return@rememberLauncherForActivityResult
        val text = current.joinToString("") { "${Instant.ofEpochMilli(it.time)} ${it.level.label.padEnd(5)} ${it.text}\n" }
        scope.launch {
            try {
                withContext(Dispatchers.IO) { resolver.openOutputStream(uri)?.use { it.write(text.encodeToByteArray()) } }
                app.store.show("Log saved", tone = CfTone.Success)
            } catch (error: IOException) {
                app.store.show("The log was not saved", error.message, CfTone.Danger)
            }
        }
    }
    return { launcher.launch("$serviceId.log") }
}
