package dev.cofob.examples.admin.pages.services

import androidx.compose.foundation.text.input.rememberTextFieldState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import dev.cofob.design.CfOption
import dev.cofob.design.CfRadioGroup
import dev.cofob.design.CfSelect
import dev.cofob.design.CfTextField
import dev.cofob.examples.admin.App
import dev.cofob.examples.admin.components.FormDialog
import dev.cofob.examples.admin.components.FormFailure
import dev.cofob.examples.admin.components.plainText
import dev.cofob.examples.admin.components.rememberSubmit
import dev.cofob.examples.admin.data.NewService
import dev.cofob.examples.admin.data.Region
import dev.cofob.examples.admin.data.ServiceType
import dev.cofob.examples.admin.store.createService

private val types = listOf(
    CfOption(ServiceType.Web, "Web", "Answers HTTP requests"),
    CfOption(ServiceType.Worker, "Worker", "Runs all the time without an address"),
    CfOption(ServiceType.Cron, "Cron", "Starts at given times and ends"),
)

@Composable
fun AddServiceDialog(app: App, onClose: () -> Unit) {
    val name = rememberTextFieldState()
    val repository = rememberTextFieldState()
    var type by rememberSaveable { mutableStateOf(ServiceType.Web) }
    var region by rememberSaveable { mutableStateOf(Region.Helsinki) }
    val submit = rememberSubmit()
    val add = {
        submit.run {
            val id = name.text.toString().trim()
            app.store.createService(NewService(id, type, region, repository.text.toString().trim()))
            onClose()
            app.navigator.openService(id)
        }
    }
    FormDialog("Add service", "Add", submit, onClose, add) {
        FormFailure("The service was not added", submit.error)
        CfTextField(
            name,
            label = "Name",
            required = true,
            hint = "It is a part of the address and does not change.",
            error = submit.field("id"),
            keyboardOptions = plainText,
        )
        CfTextField(
            repository,
            label = "Repository",
            required = true,
            placeholder = "git.example.com/platform/shop",
            error = submit.field("repository"),
            keyboardOptions = plainText,
            onKeyboardAction = { add() },
        )
        CfRadioGroup(types, type, { type = it }, "Type")
        CfSelect(Region.entries.map { CfOption(it, it.name) }, region, { region = it }, label = "Region")
    }
}
