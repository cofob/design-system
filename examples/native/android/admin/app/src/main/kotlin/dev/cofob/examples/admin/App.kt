package dev.cofob.examples.admin

import androidx.compose.foundation.text.input.TextFieldState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import dev.cofob.design.CfConfirmState
import dev.cofob.design.CfSearchField
import dev.cofob.design.CfTone
import dev.cofob.examples.admin.store.Store
import dev.cofob.examples.admin.store.startDeployment

/** What each page needs. */
class App(val store: Store, val navigator: Navigator) {
    val confirm = CfConfirmState()

    /** Moves the focus to the search field of the page. Null without a field. */
    var onSearch: (() -> Unit)? = null

    /** Starts a deployment. It has no place for an error, so a message shows it. */
    fun deploy(serviceId: String, rollbackTo: Int? = null, open: Boolean = false) = store.runSafely("$serviceId is not deploying") {
        val started = store.startDeployment(serviceId, rollbackTo, onOpen = navigator::openDeployment)
        if (open) navigator.openDeployment(started)
    }

    suspend fun askToLeave(): Boolean = confirm.ask(
        "Leave without saving?",
        "The changes to the variables are lost.",
        CfTone.Danger,
        confirmLabel = "Leave",
        cancelLabel = "Stay",
    )
}

/** The search field of a page, for the key `/`. */
@Composable
fun PageSearch(app: App, state: TextFieldState, modifier: Modifier = Modifier) {
    val focus = remember { FocusRequester() }
    DisposableEffect(app) {
        val onSearch = { focus.requestFocus() }
        val action: () -> Unit = { onSearch() }
        app.onSearch = action
        onDispose { if (app.onSearch === action) app.onSearch = null }
    }
    CfSearchField(state, modifier.focusRequester(focus), "Search")
}
