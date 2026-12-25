package dev.cofob.design.cofobonly

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.text.input.rememberTextFieldState
import androidx.compose.material3.Text
import dev.cofob.design.CfButton
import dev.cofob.design.CfSwitch
import dev.cofob.design.CfTextField
import dev.cofob.design.CofobTheme

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent {
            CofobTheme {
                Column {
                    CfTextField(rememberTextFieldState(), label = "Name")
                    CfSwitch(checked = true, onCheckedChange = {}, label = "Notifications")
                    CfButton(onClick = {}) { Text("Save") }
                }
            }
        }
    }
}
