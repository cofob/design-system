import { readFileSync } from "node:fs";
import { argb, constants, metrics, notice, pascal } from "./names.mjs";
import { accents, brushes, buttons, colors, contrast, kept } from "../windows/system-colors.mjs";

const directory = "packages/design-system-windows/src/Cofob.DesignSystem.WinUI";
const read = (path) => readFileSync(new URL(path, import.meta.url));
const winui = JSON.parse(read("../windows/winui.json"));

const dictionary = (content) => `<!-- ${notice} -->
<ResourceDictionary
    xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation"
    xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml">
${content}
</ResourceDictionary>
`;
const themes = (entries) => `    <ResourceDictionary.ThemeDictionaries>
${Object.entries(entries)
  .map(
    ([key, lines]) => `        <ResourceDictionary x:Key="${key}">
${lines.map((line) => `            ${line}\n`).join("")}        </ResourceDictionary>`,
  )
  .join("\n")}
    </ResourceDictionary.ThemeDictionaries>`;
const color = (key, value) => `<Color x:Key="${key}">#${value}</Color>`;
const brush = (key, value) => `<SolidColorBrush x:Key="${key}" Color="#${value}" />`;
const alias = (key, target) => `<StaticResource x:Key="${key}" ResourceKey="${target}" />`;
const double = (name, value) => `    <x:Double x:Key="Cf${pascal(name)}">${value}</x:Double>`;
/** Reads "token 0.5". */
const mix = (values, mapping, opacity = 1) => {
  const [token, own = 1] = mapping.split(" ");
  const [red, green, blue, alpha] = values[token];
  return argb([red, green, blue, Math.round(alpha * own * opacity)]);
};
const disabledOpacity = 0.55;
const fade = (front, back) =>
  front.map((value, index) => Math.round(value * disabledOpacity + back[index] * (1 - disabledOpacity)));
const systemBrush = (key, name) =>
  `<SolidColorBrush x:Key="${key}" Color="{ThemeResource SystemColor${name}Color}" />`;
const thickness = (name, ...values) =>
  `    <Thickness x:Key="Cf${pascal(name)}">${values.join()}</Thickness>`;
const round = (value) => Number(value.toFixed(4));

/** The tokens. A contrast theme replaces them with its system colors. */
function tokenColors(tokens) {
  const names = Object.keys(tokens.themes.light);
  const buttonBrushes = (line) =>
    Object.entries(buttons).flatMap(([variant, parts]) =>
      line(parts, (part) => `CfButton${pascal(variant)}${pascal(part)}Brush`),
    );
  const theme = (values) => [
    ...names.flatMap((name) => [
      color(`Cf${pascal(name)}Color`, argb(values[name])),
      brush(`Cf${pascal(name)}Brush`, argb(values[name])),
    ]),
    ...buttonBrushes((parts, key) => [
      ...Object.entries(parts.tokens).map(([part, mapping]) => brush(key(part), mix(values, mapping))),
      // CSS fades a disabled button as one picture. XAML fades each part, so the text gets the final color.
      brush(key("disabled"), argb(fade(values[parts.tokens.foreground], values.canvas))),
      brush(key("disabled-background"), mix(values, parts.tokens.background, disabledOpacity)),
    ]),
    `<x:Double x:Key="CfDisabledOpacity">${disabledOpacity}</x:Double>`,
    '<x:Double x:Key="CfFieldDisabledOpacity">0.7</x:Double>',
    brush("CfFieldDisabledBrush", argb(values.text)),
    brush("CfSwitchBorderDisabledBrush", argb(values["border-strong"])),
    brush("CfSwitchTrackDisabledBrush", argb(values.accent)),
    brush("CfSwitchKnobOffDisabledBrush", argb(fade(values["text-subtle"], values.canvas))),
    brush("CfSwitchKnobOnDisabledBrush", argb(fade(values["accent-contrast"], values.canvas))),
  ];
  const system = [
    ...names.flatMap((name) => {
      const target = contrast.find(([pattern]) => pattern.test(name))[1];
      return [
        alias(`Cf${pascal(name)}Color`, `SystemColor${target}Color`),
        systemBrush(`Cf${pascal(name)}Brush`, target),
      ];
    }),
    ...buttonBrushes((parts, key) => [
      ...Object.entries(parts.contrast).map(([part, target]) => systemBrush(key(part), target)),
      systemBrush(key("disabled-background"), "ButtonFace"),
    ]),
    '<x:Double x:Key="CfDisabledOpacity">1</x:Double>',
    '<x:Double x:Key="CfFieldDisabledOpacity">1</x:Double>',
    systemBrush("CfFieldDisabledBrush", "GrayText"),
    systemBrush("CfSwitchBorderDisabledBrush", "GrayText"),
    systemBrush("CfSwitchTrackDisabledBrush", "GrayText"),
    systemBrush("CfSwitchKnobOffDisabledBrush", "GrayText"),
    systemBrush("CfSwitchKnobOnDisabledBrush", "Window"),
  ];
  return themes({
    Light: theme(tokens.themes.light),
    Default: theme(tokens.themes.dark),
    HighContrast: system,
  });
}

/** The colors and brushes of WinUI with the values of the tokens, and every alias that leads to one of them. */
function systemColors(tokens) {
  const isKept = (name) => kept.some((pattern) => pattern.test(name));
  const missing = [
    ...winui.colors.filter((name) => !colors[name] && !isKept(name)),
    ...winui.gradients.filter((name) => !brushes[name]),
  ];
  const known = new Set([...winui.colors, ...winui.gradients, ...Object.keys(winui.brushes)]);
  const unknown = [...Object.keys(colors), ...Object.keys(brushes)].filter((name) => !known.has(name));
  if (missing.length + unknown.length > 0) {
    throw new Error(
      `system-colors.mjs. Not mapped: ${missing.join() || "none"}. Not in WinUI: ${unknown.join() || "none"}.`,
    );
  }

  const theme = (values, differences) => {
    const value = (mapping, opacity) => mix(values, mapping, opacity);
    const result = new Map();
    for (const [name, mapping] of Object.entries({ ...accents, ...colors })) {
      result.set(name, color(name, value(mapping)));
    }
    for (const [name, definition] of Object.entries({ ...winui.brushes, ...differences?.brushes })) {
      const [source, opacity] = definition.split(" ");
      const mapping = accents[source] ?? colors[source];
      if (mapping) result.set(name, brush(name, value(mapping, opacity)));
    }
    for (const [name, mapping] of Object.entries(brushes)) result.set(name, brush(name, value(mapping)));

    const aliases = { ...winui.aliases, ...differences?.aliases };
    const add = (name) => {
      const target = aliases[name];
      if (target === undefined || result.has(name)) return;
      add(target);
      if (result.has(target)) result.set(name, alias(name, target));
    };
    Object.keys(aliases).forEach(add);
    for (const name of differences?.without ?? []) result.delete(name);
    return [...result.values()];
  };
  return themes({
    Light: theme(tokens.themes.light),
    Default: theme(tokens.themes.dark, winui.dark),
    // Without this empty dictionary a contrast theme would get the colors of "Default".
    HighContrast: [],
  });
}

function density(values) {
  const { fonts, numbers } = metrics(values);
  const { space, control, size, focus, fontSize, lineHeight } = values;
  // The switch follows .cf-switch in components.css.
  // The line height of a button is 1 in CSS. In XAML the text is as high as the font: 1.366.
  const buttonPadding = (step, inline, block) =>
    thickness(
      `button-padding-${step}`,
      inline,
      Math.max(0, Math.floor(block - fontSize[step].small * 0.183)),
    );
  const switchSizes = { sm: 0.875, md: 1, lg: 1.25 };
  return dictionary(
    [
      ...fonts.flatMap(([name, { small, large }]) => [
        double(name, small),
        ...(small === large ? [] : [double(`${name}-wide`, large)]),
      ]),
      ...Object.entries(fontSize).map(([name, { small }]) =>
        double(`line-${name}`, round(small * lineHeight.normal)),
      ),
      ...numbers.map(([name, value]) =>
        name.startsWith("radius")
          ? `    <CornerRadius x:Key="Cf${pascal(name)}">${value}</CornerRadius>`
          : double(name, value),
      ),
      thickness("focus-margin", -(focus.width + focus.offset)),
      thickness("focus-thickness", focus.width),
      `    <CornerRadius x:Key="CfFocusRadiusMd">${values.radius.md + focus.width + focus.offset}</CornerRadius>`,
      buttonPadding("sm", space[3], space[1]),
      buttonPadding("md", space[4], space[2]),
      buttonPadding("lg", space[5], space[3]),
      ...["sm", "md", "lg"].map((step) =>
        thickness(`input-padding-${step}`, space[3], control[`padding-block-${step}`]),
      ),
      thickness("input-leading-margin", space[3], 0, space[2] - space[3], 0),
      thickness("input-trailing-margin", space[2] - space[3], 0, space[3], 0),
      thickness("field-label-margin", 0, 0, 0, space["1-5"]),
      thickness("field-message-margin", 0, space["1-5"], 0, 0),
      ...Object.entries(switchSizes).flatMap(([step, scale]) => {
        const track = (size["4-5"] + 4) * scale;
        return [
          double(`switch-width-${step}`, round((size["4-5"] * 2 + 4) * scale)),
          double(`switch-height-${step}`, round(track)),
          `    <CornerRadius x:Key="CfSwitchRadius${pascal(step)}">${round(track / 2)}</CornerRadius>`,
          double(`switch-thumb-${step}`, round((size["4-5"] - 2) * scale)),
          double(`switch-travel-${step}`, round(((size["4-5"] * 1.1) / 1.125) * scale)),
        ];
      }),
      // Sizes of WinUI
      `    <x:Double x:Key="ControlContentThemeFontSize">${fontSize.md.small}</x:Double>`,
      `    <x:Double x:Key="TextControlThemeMinHeight">${control["height-md"]}</x:Double>`,
    ].join("\n"),
  );
}

export function emitWindows(tokens) {
  const values = constants(tokens).map(([name, value]) =>
    name.startsWith("font-weight")
      ? `    <FontWeight x:Key="Cf${pascal(name)}">${value}</FontWeight>`
      : double(name, value),
  );
  return {
    [`${directory}/Themes/Tokens.xaml`]: dictionary([tokenColors(tokens), ...values].join("\n")),
    [`${directory}/Themes/SystemColors.xaml`]: dictionary(systemColors(tokens)),
    // XAML takes the weights 500 and 600 only from a variable font.
    [`${directory}/Assets/Fonts/Manrope-Variable.ttf`]: read("../fonts/Manrope-Variable.ttf"),
    ...Object.fromEntries(
      Object.entries(tokens.density).map(([step, stepValues]) => [
        `${directory}/Themes/Density.${pascal(step)}.xaml`,
        density(stepValues),
      ]),
    ),
  };
}
