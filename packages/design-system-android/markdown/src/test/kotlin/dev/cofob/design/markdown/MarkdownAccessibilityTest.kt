package dev.cofob.design.markdown

import dev.cofob.design.AccessibilityStyleTest
import dev.cofob.design.CfColorMode
import dev.cofob.design.CfDensity
import dev.cofob.design.CfStyle
import org.junit.Test

class MarkdownAccessibilityTest(style: CfStyle, colorMode: CfColorMode, density: CfDensity) :
    AccessibilityStyleTest(style, colorMode, density) {
    @Test
    fun markdown() = check {
        CfMarkdown(
            """
            # Notes

            Read [the guide](https://example.com), or `code`.

            - [x] Done

            > Quote

            | a | b |
            | - | - |
            | 1 | 2 |

            ~~~js
            start()
            ~~~
            """.trimIndent(),
        )
    }
}
