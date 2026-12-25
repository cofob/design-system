package dev.cofob.design.gallery

import androidx.compose.runtime.Composable
import dev.cofob.design.gallery.pages.ButtonPage
import dev.cofob.design.gallery.pages.SwitchPage
import dev.cofob.design.gallery.pages.TextFieldPage

/** The examples of one component. */
class Page(val title: String, val examples: List<Example>) {
    override fun toString() = title
}

class Example(val title: String, val content: @Composable () -> Unit)

val pages = listOf(ButtonPage, TextFieldPage, SwitchPage)
