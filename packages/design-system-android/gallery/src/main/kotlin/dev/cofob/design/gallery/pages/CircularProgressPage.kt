package dev.cofob.design.gallery.pages

import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.unit.dp
import dev.cofob.design.CfCircularProgress
import dev.cofob.design.CfSize
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Page
import dev.cofob.design.gallery.Wrap

@Composable
fun CircularProgressExample() {
    CfCircularProgress(0.64f, "Storage used")
}

@Composable
fun CircularProgressSizesExample() {
    Wrap(16.dp) {
        CfCircularProgress(0.25f, "CPU", size = CfSize.Sm)
        CfCircularProgress(0.5f, "Memory", size = CfSize.Md)
        CfCircularProgress(0.75f, "Disk", size = CfSize.Lg)
    }
}

@Composable
fun CircularProgressFormatExample() {
    CfCircularProgress(3f, "Completed lessons", max = 8f, valueLabel = "3 / 8")
}

@Composable
fun CircularProgressHiddenValueExample() {
    Wrap {
        CfCircularProgress(0.4f, "Upload", size = CfSize.Sm, showValue = false)
        Text("Uploading 2 of 5 files")
    }
}

@Composable
fun CircularProgressAnimatedExample() {
    CfCircularProgress(0.3f, "Synchronization", animated = true)
}

val CircularProgressPage = Page(
    "CircularProgress",
    listOf(
        Example("Basic") { CircularProgressExample() },
        Example("Sizes") { CircularProgressSizesExample() },
        Example("Custom value") { CircularProgressFormatExample() },
        Example("Hidden value") { CircularProgressHiddenValueExample() },
        Example("Animated") { CircularProgressAnimatedExample() },
    ),
)
