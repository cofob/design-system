package dev.cofob.design.gallery.pages

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.unit.dp
import dev.cofob.design.CfOrientation
import dev.cofob.design.CfStep
import dev.cofob.design.CfStepState
import dev.cofob.design.CfStepper
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Page

@Composable
fun StepperExample() {
    val steps = listOf(CfStep("account", "Account"), CfStep("domain", "Domain"), CfStep("review", "Review"))
    CfStepper(steps, currentStep = "domain")
}

@Composable
fun StepperVerticalExample() {
    val steps = listOf(
        CfStep("packed", "Packed", description = "14 July"),
        CfStep("sent", "Sent", description = "15 July"),
        CfStep("delivered", "Delivered", description = "Expected on 17 July"),
    )
    CfStepper(steps, currentStep = "sent", orientation = CfOrientation.Vertical, completeLabel = "Done")
}

@Composable
fun StepperFailedExample() {
    val steps = listOf(
        CfStep("build", "Build"),
        CfStep("test", "Test", description = "2 tests failed", state = CfStepState.Error),
        CfStep("deploy", "Deploy"),
    )
    CfStepper(steps, currentStep = "test", errorLabel = "Not passed")
}

@Composable
fun StepperButtonsExample() {
    val steps = listOf(
        CfStep("address", "Address"),
        CfStep("payment", "Payment"),
        CfStep("confirm", "Confirm", enabled = false),
    )
    var step by remember { mutableStateOf("address") }
    Column(verticalArrangement = Arrangement.spacedBy(16.dp)) {
        CfStepper(steps, step, onStepChange = { step = it })
        Text("Current step: $step")
    }
}

val StepperPage = Page(
    "Stepper",
    listOf(
        Example("Basic") { StepperExample() },
        Example("Vertical") { StepperVerticalExample() },
        Example("Failed step") { StepperFailedExample() },
        Example("Buttons") { StepperButtonsExample() },
    ),
)
