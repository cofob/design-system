package dev.cofob.design.gallery

import android.content.Context
import kotlinx.serialization.ExperimentalSerializationApi
import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.decodeFromStream
import java.io.FileNotFoundException

/** The texts of the app. The format is in `tools/native-docs/format.ts`. */
@Serializable
class Docs(
    val title: String,
    val description: List<Span>,
    val site: String,
    val installation: List<Block>,
    val rules: List<Block>,
    val accessibility: List<Block>,
    val foundations: Foundations,
    val examples: List<ExampleApp>,
    val groups: List<Group>,
) {
    val components: List<Component> get() = groups.flatMap { it.components }

    fun component(name: String): Component? = components.find { it.name == name }

    @Serializable
    class Span(val text: String, val code: Boolean = false, val component: String? = null, val url: String? = null)

    @Serializable
    class Block(val kind: Kind, val content: List<Span> = emptyList(), val items: List<Item> = emptyList(), val code: Code? = null)

    @Serializable
    enum class Kind {
        @SerialName("heading") Heading,
        @SerialName("paragraph") Paragraph,
        @SerialName("list") List,
        @SerialName("code") Code,
    }

    @Serializable
    class Item(val content: List<Span>, val items: List<Item> = emptyList())

    @Serializable
    class Code(val language: String, val text: String, val colors: List<Int>)

    @Serializable
    class Foundations(val colors: List<TokenGroup>, val sizes: List<TokenGroup>)

    @Serializable
    class TokenGroup(val title: String, val tokens: List<Token>)

    @Serializable
    class Token(val name: String, val use: String = "")

    @Serializable
    class ExampleApp(val title: String, val description: String, val url: String)

    @Serializable
    class Group(val title: String, val components: List<Component>)

    @Serializable
    class Component(
        val name: String,
        val slug: String,
        val description: List<Span>,
        val use: List<Span> = emptyList(),
        val instead: List<Alternative> = emptyList(),
        val states: List<State>,
        val page: String? = null,
        val source: String? = null,
        val examples: List<Example>,
        val api: Code? = null,
    ) {
        val state: State get() = states.single()
        val available: Boolean get() = state.state == Progress.Done
    }

    @Serializable
    class Alternative(val component: String, val content: List<Span>)

    @Serializable
    class State(
        val state: Progress,
        val names: List<String> = emptyList(),
        val note: List<Span> = emptyList(),
        val reason: List<Span> = emptyList(),
    )

    @Serializable
    enum class Progress {
        @SerialName("done") Done,
        @SerialName("planned") Planned,
        @SerialName("none") None,
    }

    @Serializable
    class Example(val title: String, val code: List<Code>)

    companion object {
        private val json = Json { ignoreUnknownKeys = true }

        /** Null if the app was built without the file. */
        @OptIn(ExperimentalSerializationApi::class)
        fun load(context: Context): Docs? = try {
            context.assets.open("docs.json").use { json.decodeFromStream(it) }
        } catch (_: FileNotFoundException) {
            null
        }
    }
}
