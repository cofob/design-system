package dev.cofob.examples.admin.pages.service

import androidx.activity.compose.BackHandler
import androidx.activity.compose.LocalActivity
import androidx.compose.foundation.layout.Column
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import dev.cofob.design.CfActionBar
import dev.cofob.design.CfButton
import dev.cofob.design.CfButtonVariant
import dev.cofob.design.CfCheckbox
import dev.cofob.design.CfEmptyState
import dev.cofob.design.CfFieldList
import dev.cofob.design.CfPasswordInput
import dev.cofob.design.CfTextField
import dev.cofob.design.CfToastAction
import dev.cofob.design.CfTone
import dev.cofob.examples.admin.App
import dev.cofob.examples.admin.components.FormFailure
import dev.cofob.examples.admin.components.Loaded
import dev.cofob.examples.admin.components.plainText
import dev.cofob.examples.admin.components.rememberSubmit
import dev.cofob.examples.admin.server.ApiError
import dev.cofob.examples.admin.store.Resource
import dev.cofob.examples.admin.store.VariablesForm

@Composable
fun Variables(app: App, serviceId: String) {
    val store = app.store
    var error by remember { mutableStateOf<String?>(null) }
    var attempt by remember { mutableIntStateOf(0) }
    var form by remember { mutableStateOf(store.variables?.takeIf { it.serviceId == serviceId }) }
    LaunchedEffect(attempt) {
        if (form != null) return@LaunchedEffect
        error = null
        try {
            form = VariablesForm(serviceId, store.loadVariables(serviceId)).also { store.variables = it }
        } catch (failure: ApiError) {
            error = failure.message
        }
    }
    Loaded("variables", Resource(form, error = error), { attempt += 1 }) { VariableFields(it) }

    val changed = form?.let { it.changes > 0 } == true
    BackHandler(changed, app.navigator::back)
    DisposableEffect(changed) {
        val guard = if (changed) app::askToLeave else null
        app.navigator.guard = guard
        onDispose { if (app.navigator.guard === guard) app.navigator.guard = null }
    }
    val activity = LocalActivity.current
    DisposableEffect(Unit) {
        // The changes stay after a rotation, but not after the person leaves the page.
        onDispose { if (activity?.isChangingConfigurations != true) store.variables = null }
    }
}

@Composable
private fun VariableFields(form: VariablesForm) {
    if (form.fields.isEmpty()) CfEmptyState("No variables")
    CfFieldList(
        form.fields,
        { form.fields = it },
        form::createField,
        label = "Variables",
        addLabel = "Add variable",
        itemLabel = { form.fields.getOrNull(it - 1)?.key?.text?.toString()?.ifEmpty { null } ?: "Variable $it" },
        columns = listOf(2f, 3f, 1f),
    ) { _, field ->
        CfTextField(field.key, label = "Name", error = form.error(field), keyboardOptions = plainText)
        if (field.secret) {
            CfPasswordInput(field.value, label = "Value", contentType = null, toggleLabel = "Show the value")
        } else {
            CfTextField(field.value, label = "Value", keyboardOptions = plainText)
        }
        CfCheckbox(field.secret, { field.secret = it }, "Secret")
    }
}

/** The number of changes with the buttons to save them. */
@Composable
fun VariablesBar(app: App, serviceId: String) {
    val form = app.store.variables?.takeIf { it.serviceId == serviceId } ?: return
    val submit = rememberSubmit()
    val save = {
        if (form.validate()) {
            submit.run {
                val variables = form.current
                app.store.saveVariables(serviceId, variables)
                form.markSaved(variables)
                app.store.show(
                    "Variables saved",
                    "The next deployment uses them.",
                    CfTone.Success,
                    CfToastAction("Deploy") { app.deploy(serviceId) },
                )
            }
        }
    }
    Column {
        FormFailure("The variables were not saved", submit.error)
        CfActionBar({
            CfButton(form::discard, variant = CfButtonVariant.Secondary, enabled = form.changes > 0 && !submit.pending) { Text("Discard") }
            CfButton(save, enabled = form.changes > 0, loading = submit.pending) { Text("Save") }
        }) { Text(if (form.changes == 0) "No changes" else if (form.changes == 1) "1 change" else "${form.changes} changes") }
    }
}
