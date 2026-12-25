package dev.cofob.examples.admin.components

import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardCapitalization
import dev.cofob.design.CfButton
import dev.cofob.design.CfButtonVariant
import dev.cofob.design.CfDialog
import dev.cofob.design.CfOption
import dev.cofob.design.CfSelect
import dev.cofob.examples.admin.data.label
import dev.cofob.examples.admin.server.ApiError
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.launch

/** A keyboard for names and addresses, without corrections. */
val plainText = KeyboardOptions(KeyboardCapitalization.None, autoCorrectEnabled = false, imeAction = ImeAction.Next)

/** Sends a form and keeps the error of the server. */
class Submit(private val scope: CoroutineScope) {
    var pending by mutableStateOf(false)
        private set
    var error by mutableStateOf<ApiError?>(null)

    fun field(name: String): String? = error?.fields?.get(name)

    fun run(action: suspend () -> Unit) {
        if (pending) return
        pending = true
        scope.launch {
            try {
                error = null
                action()
            } catch (failure: ApiError) {
                error = failure
            } finally {
                pending = false
            }
        }
    }
}

@Composable
fun rememberSubmit(): Submit {
    val scope = rememberCoroutineScope()
    return remember(scope) { Submit(scope) }
}

/** A dialog with fields and the buttons "Cancel" and [action]. */
@Composable
fun FormDialog(
    title: String,
    action: String,
    submit: Submit,
    onClose: () -> Unit,
    onSubmit: () -> Unit,
    description: String? = null,
    variant: CfButtonVariant = CfButtonVariant.Primary,
    enabled: Boolean = true,
    fields: @Composable ColumnScope.() -> Unit,
) = CfDialog(
    onClose,
    title,
    description = description,
    fullScreenOnPhone = true,
    footer = {
        Inline {
            CfButton(onClose, variant = CfButtonVariant.Secondary) { Text("Cancel") }
            CfButton(onSubmit, variant = variant, enabled = enabled, loading = submit.pending) { Text(action) }
        }
    },
) { Stack(content = fields) }

/** A select with an option for all values. */
@Composable
fun <T : Enum<T>> FilterSelect(label: String, all: String, values: List<T>, selected: T?, modifier: Modifier = Modifier, onChange: (T?) -> Unit) {
    val options = listOf(CfOption(-1, all)) + values.map { CfOption(it.ordinal, it.label) }
    CfSelect(options, selected?.ordinal ?: -1, { onChange(values.getOrNull(it)) }, modifier, label)
}
