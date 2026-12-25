package dev.cofob.examples.admin.pages.service

import androidx.compose.foundation.text.input.rememberTextFieldState
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.unit.dp
import dev.cofob.design.CfButton
import dev.cofob.design.CfButtonVariant
import dev.cofob.design.CfFieldset
import dev.cofob.design.CfNumberField
import dev.cofob.design.CfOption
import dev.cofob.design.CfSelect
import dev.cofob.design.CfSwitch
import dev.cofob.design.CfTextField
import dev.cofob.design.CfTextarea
import dev.cofob.design.CfTone
import dev.cofob.examples.admin.App
import dev.cofob.examples.admin.LocalFormat
import dev.cofob.examples.admin.components.FormDialog
import dev.cofob.examples.admin.components.FormFailure
import dev.cofob.examples.admin.components.Grid
import dev.cofob.examples.admin.components.Section
import dev.cofob.examples.admin.components.plainText
import dev.cofob.examples.admin.components.rememberSubmit
import dev.cofob.examples.admin.data.Service
import dev.cofob.examples.admin.data.ServiceSettings
import dev.cofob.examples.admin.data.memorySizes
import dev.cofob.examples.admin.store.deleteServiceWithBackups
import dev.cofob.examples.admin.store.saveServiceSettings

private const val MAX_INSTANCES = 40.0

@Composable
fun Settings(app: App, service: Service) = Grid(
    640.dp,
    items = listOf(
        { Section("Settings") { SettingsForm(app, service) } },
        {
            Section("Delete the service") {
                var asking by rememberSaveable { mutableStateOf(false) }
                Text("Deletes ${service.id}, its variables, and all its backups. You cannot undo this action.")
                CfButton({ asking = true }, variant = CfButtonVariant.Danger) { Text("Delete service") }
                if (asking) DeleteServiceDialog(app, service.id) { asking = false }
            }
        },
    ),
)

@Composable
private fun SettingsForm(app: App, service: Service) {
    val format = LocalFormat.current
    val description = rememberTextFieldState(service.description)
    val branch = rememberTextFieldState(service.branch)
    val healthPath = rememberTextFieldState(service.healthPath)
    var instances by rememberSaveable { mutableStateOf<Double?>(service.instances.toDouble()) }
    var memory by rememberSaveable { mutableIntStateOf(service.memory) }
    var autoDeploy by rememberSaveable { mutableStateOf(service.autoDeploy) }
    val submit = rememberSubmit()

    FormFailure("The settings were not saved", submit.error)
    CfTextarea(description, label = "Description", maxLength = 120, showCount = true, rows = 2, maxRows = 5)
    CfTextField(branch, label = "Branch", error = submit.field("branch"), keyboardOptions = plainText)
    CfTextField(
        healthPath,
        label = "Health check path",
        hint = "Without a path, the check only looks for the process.",
        error = submit.field("healthPath"),
        keyboardOptions = plainText,
    )
    CfFieldset("Size") {
        CfNumberField(instances, { instances = it }, label = "Instances", error = submit.field("instances"), min = 1.0, max = MAX_INSTANCES)
        CfSelect(memorySizes.map { CfOption(it, format.memory(it)) }, memory, { memory = it }, label = "Memory of each instance")
    }
    CfSwitch(autoDeploy, { autoDeploy = it }, "Deploy each new commit")
    CfButton({
        submit.run {
            val settings = ServiceSettings(
                description = description.text.trim().toString(),
                branch = branch.text.trim().toString(),
                healthPath = healthPath.text.trim().toString(),
                instances = instances?.toInt() ?: 1,
                memory = memory,
                autoDeploy = autoDeploy,
            )
            app.store.saveServiceSettings(service.id, settings)
            app.store.show("Settings saved", tone = CfTone.Success)
        }
    }, loading = submit.pending) { Text("Save") }
}

/** The person types the name, because this action has no undo. */
@Composable
private fun DeleteServiceDialog(app: App, serviceId: String, onClose: () -> Unit) {
    val name = rememberTextFieldState()
    val submit = rememberSubmit()
    val matches = name.text.trim().toString() == serviceId
    val delete = {
        if (matches) {
            submit.run {
                app.store.deleteServiceWithBackups(serviceId)
                app.navigator.closeService(serviceId)
            }
        }
    }
    FormDialog(
        "Delete $serviceId and its backups?",
        "Delete",
        submit,
        onClose,
        delete,
        description = "You cannot undo this action.",
        variant = CfButtonVariant.Danger,
        enabled = matches,
    ) {
        FormFailure("The service was not deleted", submit.error)
        CfTextField(name, label = "Type $serviceId to continue", keyboardOptions = plainText, onKeyboardAction = { delete() })
    }
}
