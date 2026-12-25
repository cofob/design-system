import { camel, constants, metrics, notice, rgba } from "./names.mjs";

const themes = {
  light: "light",
  dark: "dark",
  highContrastLight: "highContrastLight",
  highContrastDark: "highContrastDark",
};

export function emitApple(tokens) {
  const colors = Object.keys(tokens.themes.light);
  const steps = Object.fromEntries(
    Object.entries(tokens.density).map(([name, step]) => [name, metrics(step)]),
  );
  const { fonts, numbers } = steps.comfortable;
  const shadow = (layers) =>
    `[${layers.map(({ x, y, blur, color }) => `CfShadow(x: ${x}, y: ${y}, blur: ${blur}, color: 0x${rgba(color)})`).join(", ")}]`;
  const source = `// ${notice}
// swift-format-ignore-file

/// Colors of one theme.
public struct CfPalette: Sendable, Equatable {
${colors.map((name) => `  public let ${camel(name)}: CfRGBA`).join("\n")}
${Object.entries(themes)
  .map(
    ([theme, name]) => `
  public static let ${name} = CfPalette(
${colors.map((color) => `    ${camel(color)}: 0x${rgba(tokens.themes[theme][color])}`).join(",\n")}
  )`,
  )
  .join("\n")}
}

/// Sizes of one density step, in points. The package changes some of them for touch devices.
public struct CfMetrics: Sendable, Equatable {
${fonts.map(([name]) => `  public let ${camel(name)}: CfFontSize`).join("\n")}
${numbers.map(([name]) => `  public package(set) var ${camel(name)}: Double`).join("\n")}
${Object.entries(steps)
  .map(
    ([step, values]) => `
  public static let ${step} = CfMetrics(
${[
  ...values.fonts.map(
    ([name, { small, large }]) => `    ${camel(name)}: CfFontSize(small: ${small}, large: ${large})`,
  ),
  ...values.numbers.map(([name, value]) => `    ${camel(name)}: ${value}`),
].join(",\n")}
  )`,
  )
  .join("\n")}
}

/// Values that follow neither the theme nor the density. Durations are in milliseconds, letter spacing is in em.
public enum CfConstants {
${constants(tokens)
  .map(([name, value]) => `  public static let ${camel(name)}: Double = ${value}`)
  .join("\n")}
${Object.entries(tokens.ease)
  .map(([name, value]) => `  public static let ${camel(`ease-${name}`)}: [Double] = [${value.join(", ")}]`)
  .join("\n")}
${Object.entries(tokens.shadow)
  .flatMap(([name, values]) =>
    ["light", "dark"].map(
      (theme) =>
        `  public static let ${camel(`shadow-${name}-${theme}`)}: [CfShadow] = ${shadow(values[theme])}`,
    ),
  )
  .join("\n")}
}
`;
  return { "packages/design-system-apple/Sources/CofobTokens/Tokens.generated.swift": source };
}
