package dev.cofob.design.gallery

import dev.cofob.design.tokens.CfColors
import dev.cofob.design.tokens.CfMetrics
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.RuntimeEnvironment

/** The texts that the tests use. */
val testDocs: Docs
    get() = checkNotNull(Docs.load(RuntimeEnvironment.getApplication())) { "Run \"npm run docs:native\"." }

/** Compares the documentation with the examples of the app. */
@RunWith(RobolectricTestRunner::class)
class DocsTest {
    private val docs = testDocs

    @Test
    fun everyComponentHasItsTexts() = docs.components.forEach { component ->
        val name = component.name
        assertTrue(name, component.description.isNotEmpty())
        if (component.available) {
            // The controls of Compose have their own documentation.
            assertTrue(name, component.api != null || component.state.names.none { it.startsWith("Cf") })
        } else {
            assertTrue(name, component.state.state == Docs.Progress.Planned || component.state.reason.isNotEmpty())
        }
        component.page?.let { title ->
            val live = pages.find { it.title == title }?.examples.orEmpty()
            assertEquals(name, live.map { it.title }.sorted(), component.examples.map { it.title }.sorted())
            assertTrue(name, component.examples.all { it.code.isNotEmpty() })
        }
    }

    @Test
    fun everyExampleIsOnThePageOfAComponent() =
        assertEquals(emptySet<String>(), pages.map { it.title }.toSet() - docs.components.mapNotNull { it.page }.toSet())

    @Test
    fun everyTokenHasAValue() {
        val metrics = CfMetrics.Comfortable
        val names = CfColors.Light.toMap().keys + metrics.fontSizes().keys + metrics.factors().keys + metrics.lengths().keys
        val tokens = (docs.foundations.colors + docs.foundations.sizes).flatMap { it.tokens }.map { it.name }
        assertEquals(emptySet<String>(), tokens.toSet() - names)
    }

    @Test
    fun linksToComponentsHaveAPage() {
        val links = docs.components.flatMap { it.instead }.map { it.component } +
            (docs.rules + docs.installation + docs.accessibility).flatMap { it.content }.mapNotNull { it.component }
        assertEquals(emptyList<String>(), links.filter { docs.component(it) == null })
    }
}
