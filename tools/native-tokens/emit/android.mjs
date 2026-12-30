import { argb, camel, constants, metrics, notice, pascal } from "./names.mjs";

export function emitAndroid(tokens) {
  const colors = Object.keys(tokens.themes.light);
  const steps = Object.fromEntries(
    Object.entries(tokens.density).map(([name, step]) => [name, metrics(step)]),
  );
  const { fonts, numbers } = steps.comfortable;
  steps["dense-touch"] = {
    fonts: steps.dense.fonts,
    numbers: steps.dense.numbers.map(([name, value]) => [name, tokens.denseTouch[name] ?? value]),
  };
  const accents = [...colors.filter((name) => name.startsWith("accent")), "focus", "marker"];
  const radii = numbers.map(([name]) => name).filter((name) => name.startsWith("radius") && name !== "radius-full");
  const map = (names) => names.map((name) => `        "${camel(name)}" to ${camel(name)},`).join("\n");
  const named = (type) => numbers.map(([name]) => name).filter((name) => kind(name) === type);
  const iconMaxSize = (step) => tokens.density[step === "dense-touch" ? "dense" : step].iconMaxSize;
  const isFactor = (name) => name.startsWith("line-height") || name === "density-scale";
  const isFont = (name) => name === "table-font-size";
  const kind = (name) => (isFactor(name) ? "Float" : isFont(name) ? "TextUnit" : "Dp");
  const literal = (name, value) =>
    isFactor(name) ? `${value}f` : isFont(name) ? `${value}.sp` : `${value}.dp`;
  const constant = (name, value) => {
    if (name.startsWith("font-weight")) return ["FontWeight", `FontWeight(${value})`];
    if (name.startsWith("letter-spacing")) return ["TextUnit", value < 0 ? `(${value}).em` : `${value}.em`];
    if (name.startsWith("duration")) return ["Int", `${value}`];
    return ["Dp", `${value}.dp`];
  };
  const shadow = (layers) =>
    `listOf(${layers.map(({ x, y, blur, color }) => `CfShadow(${x}.dp, ${y}.dp, ${blur}.dp, Color(0x${argb(color)}))`).join(", ")})`;
  const source = `// ${notice}
@file:Suppress("ktlint", "MagicNumber", "LargeClass")

package dev.cofob.design.tokens

import androidx.compose.animation.core.CubicBezierEasing
import androidx.compose.runtime.Immutable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.TextUnit
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.em
import androidx.compose.ui.unit.sp

/** Font size for narrow and for wide windows. */
@Immutable
public class CfFontSize internal constructor(public val small: TextUnit, public val large: TextUnit)

/** One layer of a shadow. */
@Immutable
public class CfShadow internal constructor(public val x: Dp, public val y: Dp, public val blur: Dp, public val color: Color)

/** Colors of one theme. */
@Immutable
public class CfColors internal constructor(
${colors.map((name) => `    public val ${camel(name)}: Color,`).join("\n")}
) {
    /** The theme with another accent. */
    internal fun copy(
${accents.map((name) => `        ${camel(name)}: Color,`).join("\n")}
    ): CfColors = CfColors(
${colors.map((name) => `        ${camel(name)} = ${camel(name)},`).join("\n")}
    )

    /** All colors with their names, for example for a theme editor. */
    public fun toMap(): Map<String, Color> = mapOf(
${map(colors)}
    )

    public companion object {
${Object.entries(tokens.themes)
  .map(
    ([theme, values]) => `        public val ${pascal(theme)}: CfColors = CfColors(
${colors.map((name) => `            ${camel(name)} = Color(0x${argb(values[name])}),`).join("\n")}
        )`,
  )
  .join("\n")}
    }
}

/** Sizes of one density step. */
@Immutable
public class CfMetrics internal constructor(
${fonts.map(([name]) => `    public val ${camel(name)}: CfFontSize,`).join("\n")}
${numbers.map(([name]) => `    public val ${camel(name)}: ${kind(name)},`).join("\n")}
    /** Largest icon in a control, or null for no limit. */
    public val iconMaxSize: Dp?,
) {
    /** The same step with other corners. */
    internal fun copy(
${radii.map((name) => `        ${camel(name)}: Dp,`).join("\n")}
    ): CfMetrics = CfMetrics(
${[...fonts, ...numbers].map(([name]) => `        ${camel(name)} = ${camel(name)},`).join("\n")}
        iconMaxSize = iconMaxSize,
    )

    /** All font sizes with their names. */
    public fun fontSizes(): Map<String, CfFontSize> = mapOf(
${map(fonts.map(([name]) => name))}
    )

    /** All line heights and other factors with their names. */
    public fun factors(): Map<String, Float> = mapOf(
${map(named("Float"))}
    )

    /** All lengths with their names. */
    public fun lengths(): Map<String, Dp> = mapOf(
${map(named("Dp"))}
    )

    public companion object {
${Object.entries(steps)
  .map(
    ([
      step,
      values,
    ]) => `        ${step === "dense-touch" ? "internal" : "public"} val ${pascal(step)}: CfMetrics = CfMetrics(
${values.fonts.map(([name, { small, large }]) => `            ${camel(name)} = CfFontSize(${small}.sp, ${large}.sp),`).join("\n")}
${values.numbers.map(([name, value]) => `            ${camel(name)} = ${literal(name, value)},`).join("\n")}
            iconMaxSize = ${iconMaxSize(step) === null ? "null" : `${iconMaxSize(step)}.dp`},
        )`,
  )
  .join("\n")}
    }
}

/** Values that follow neither the theme nor the density. Durations are in milliseconds. */
public object CfConstants {
${constants(tokens)
  .map(([name, value]) => {
    const [kind, code] = constant(name, value);
    return `    public val ${camel(name)}: ${kind} = ${code}`;
  })
  .join("\n")}
${Object.entries(tokens.ease)
  .map(
    ([name, value]) =>
      `    public val ${camel(`ease-${name}`)}: CubicBezierEasing = CubicBezierEasing(${value.map((part) => `${part}f`).join(", ")})`,
  )
  .join("\n")}
${Object.entries(tokens.shadow)
  .flatMap(([name, values]) =>
    ["light", "dark"].map(
      (theme) =>
        `    public val ${camel(`shadow-${name}-${theme}`)}: List<CfShadow> = ${shadow(values[theme])}`,
    ),
  )
  .join("\n")}
}
`;
  return { "packages/design-system-android/core/src/main/kotlin/dev/cofob/design/tokens/Tokens.kt": source };
}
