package dev.cofob.examples.admin.components

import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import dev.cofob.design.CfAlert
import dev.cofob.design.CfButton
import dev.cofob.design.CfButtonVariant
import dev.cofob.design.CfSize
import dev.cofob.design.CfSkeleton
import dev.cofob.design.CfSkeletonVariant
import dev.cofob.design.CfTone
import dev.cofob.examples.admin.data.Item
import dev.cofob.examples.admin.server.ApiError
import dev.cofob.examples.admin.store.Resource
import dev.cofob.examples.admin.store.ServerList

/**
 * Shows a placeholder, an error, or the data. Old data stays below the error of a reload.
 *
 * @param name name of the data in messages, such as "backups".
 */
@Composable
fun <T : Item> Loaded(name: String, list: ServerList<T>, content: @Composable (List<T>) -> Unit) =
    Loaded(name, list.resource, list::load, content)

@Composable
fun <T : Any> Loaded(name: String, resource: Resource<T>, onRetry: () -> Unit, content: @Composable (T) -> Unit) {
    if (resource.error != null) LoadError("The $name did not load", resource.error, resource.loading, onRetry)
    if (resource.data != null) {
        content(resource.data)
    } else if (resource.error == null) {
        Stack(Modifier.semantics { contentDescription = "Loading $name" }) {
            for (width in listOf(0.4f, 1f, 0.7f)) CfSkeleton(Modifier.fillMaxWidth(width), CfSkeletonVariant.Text)
        }
    }
}

@Composable
fun LoadError(title: String, error: String, loading: Boolean, onRetry: () -> Unit) = CfAlert(title = title, tone = CfTone.Danger) {
    Text(error)
    CfButton(onRetry, variant = CfButtonVariant.Secondary, size = CfSize.Sm, loading = loading) { Text("Try again") }
}

/** Error of a form that belongs to no field. */
@Composable
fun FormFailure(title: String, error: ApiError?) {
    if (error != null && error.fields.isEmpty()) CfAlert(title = title, tone = CfTone.Danger) { Text(error.message) }
}
