import { constants, metrics, notice, rgba, snake } from "./names.mjs";

const float = (value) => (Number.isInteger(value) ? `${value}.0` : `${value}`);

export function emitGpui(tokens) {
  const colors = Object.keys(tokens.themes.light);
  const steps = Object.fromEntries(
    Object.entries(tokens.density).map(([name, step]) => [name, metrics(step)]),
  );
  const { fonts, numbers } = steps.comfortable;
  const shadow = (layers) =>
    `&[${layers.map(({ x, y, blur, color }) => `Shadow { x: ${float(x)}, y: ${float(y)}, blur: ${float(blur)}, color: 0x${rgba(color)} }`).join(", ")}]`;
  const upper = (name) => snake(name).toUpperCase();
  const themeName = {
    light: "LIGHT",
    dark: "DARK",
    highContrastLight: "HIGH_CONTRAST_LIGHT",
    highContrastDark: "HIGH_CONTRAST_DARK",
  };
  const source = `// ${notice}
// Colors are 0xRRGGBBAA. Sizes are pixels at a root font size of 16.
#![cfg_attr(rustfmt, rustfmt_skip)]

/// Font size for narrow and for wide windows.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct FontSize {
    pub small: f32,
    pub large: f32,
}

/// One layer of a shadow.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Shadow {
    pub x: f32,
    pub y: f32,
    pub blur: f32,
    pub color: u32,
}

/// Colors of one theme.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct Palette {
${colors.map((name) => `    pub ${snake(name)}: u32,`).join("\n")}
}

impl Palette {
    /// All colors with their names, for example for a theme editor.
    pub fn colors(&self) -> [(&'static str, u32); ${colors.length}] {
        [
${colors.map((name) => `            ("${snake(name)}", self.${snake(name)}),`).join("\n")}
        ]
    }

${Object.entries(tokens.themes)
  .map(
    ([theme, values]) => `    pub const ${themeName[theme]}: Self = Self {
${colors.map((name) => `        ${snake(name)}: 0x${rgba(values[name])},`).join("\n")}
    };`,
  )
  .join("\n")}
}

/// Sizes of one density step.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Metrics {
${fonts.map(([name]) => `    pub ${snake(name)}: FontSize,`).join("\n")}
${numbers.map(([name]) => `    pub ${snake(name)}: f32,`).join("\n")}
}

impl Metrics {
    /// All font sizes with their names.
    pub fn fonts(&self) -> [(&'static str, FontSize); ${fonts.length}] {
        [
${fonts.map(([name]) => `            ("${snake(name)}", self.${snake(name)}),`).join("\n")}
        ]
    }

    /// All other values with their names.
    pub fn values(&self) -> [(&'static str, f32); ${numbers.length}] {
        [
${numbers.map(([name]) => `            ("${snake(name)}", self.${snake(name)}),`).join("\n")}
        ]
    }

${Object.entries(steps)
  .map(
    ([step, values]) => `    pub const ${step.toUpperCase()}: Self = Self {
${values.fonts.map(([name, { small, large }]) => `        ${snake(name)}: FontSize { small: ${float(small)}, large: ${float(large)} },`).join("\n")}
${values.numbers.map(([name, value]) => `        ${snake(name)}: ${float(value)},`).join("\n")}
    };`,
  )
  .join("\n")}
}

// Values that follow neither the theme nor the density. Durations are in milliseconds, letter spacing is in em.
${constants(tokens)
  .map(([name, value]) => `pub const ${upper(name)}: f32 = ${float(value)};`)
  .join("\n")}
${Object.entries(tokens.ease)
  .map(([name, value]) => `pub const ${upper(`ease-${name}`)}: [f32; 4] = [${value.map(float).join(", ")}];`)
  .join("\n")}
${Object.entries(tokens.shadow)
  .flatMap(([name, values]) =>
    ["light", "dark"].map(
      (theme) => `pub const ${upper(`shadow-${name}-${theme}`)}: &[Shadow] = ${shadow(values[theme])};`,
    ),
  )
  .join("\n")}
`;
  return { "packages/design-system-gpui/src/tokens.rs": source };
}
