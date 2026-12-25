package dev.cofob.design.gallery.pages

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import dev.cofob.design.CfButton
import dev.cofob.design.CfCard
import dev.cofob.design.CfSkeleton
import dev.cofob.design.CfSkeletonVariant
import dev.cofob.design.gallery.Example
import dev.cofob.design.gallery.Page
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

@Composable
fun SkeletonExample() {
    CfSkeleton(Modifier.size(256.dp, 64.dp))
}

@Composable
fun SkeletonVariantsExample() {
    Column(verticalArrangement = Arrangement.spacedBy(16.dp)) {
        CfSkeleton(Modifier.width(192.dp), CfSkeletonVariant.Text)
        CfSkeleton(Modifier.size(192.dp, 96.dp))
        CfSkeleton(Modifier.size(48.dp), CfSkeletonVariant.Circle)
    }
}

@Composable
fun SkeletonCardExample() {
    CfCard(Modifier.fillMaxWidth().semantics { contentDescription = "Loading the profile" }) {
        Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
            CfSkeleton(Modifier.size(48.dp), CfSkeletonVariant.Circle)
            CfSkeleton(Modifier.fillMaxWidth(0.4f), CfSkeletonVariant.Text)
            CfSkeleton(Modifier.fillMaxWidth(0.8f), CfSkeletonVariant.Text)
        }
    }
}

@Composable
fun SkeletonLoadingExample() {
    var loading by remember { mutableStateOf(false) }
    val scope = rememberCoroutineScope()
    Column(verticalArrangement = Arrangement.spacedBy(16.dp)) {
        if (loading) CfSkeleton(Modifier.width(224.dp), CfSkeletonVariant.Text) else Text("Last sync: 2 minutes ago")
        CfButton(onClick = {
            scope.launch {
                loading = true
                delay(2000)
                loading = false
            }
        }) { Text("Refresh") }
    }
}

val SkeletonPage = Page(
    "Skeleton",
    listOf(
        Example("Basic") { SkeletonExample() },
        Example("Variants") { SkeletonVariantsExample() },
        Example("In a card") { SkeletonCardExample() },
        Example("Loading content") { SkeletonLoadingExample() },
    ),
)
