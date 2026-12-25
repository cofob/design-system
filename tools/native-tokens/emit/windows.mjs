import { readFileSync } from "node:fs";
import { argb, constants, metrics, notice, pascal } from "./names.mjs";
import {
  accents,
  brushes,
  buttons,
  cofobBrushes,
  colors,
  contrast,
  kept,
} from "../windows/system-colors.mjs";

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

  const theme = (mode, differences) => {
    const values = tokens.themes[mode];
    const value = (mapping, opacity) => mix(values, mapping[mode] ?? mapping, opacity);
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
    Light: theme("light"),
    Default: theme("dark", winui.dark),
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
        // A style of a heading stops the application if one density does not have the resource.
        ...(/^[2-5]xl$/.test(name.replace("font-", "")) ? [double(`${name}-wide`, large)] : []),
      ]),
      ...Object.entries(fontSize).map(([name, { small }]) =>
        double(`line-${name}`, round(small * lineHeight.normal)),
      ),
      // The size in a narrow window. In a wider window CfFluidHeading makes the heading larger, up to the size "wide".
      ...["lg", "xl", "2xl", "3xl", "4xl", "5xl"].flatMap((name) => {
        const heading = fontSize[name].small;
        return [
          double(`heading-${name}`, heading),
          double(`heading-line-${name}`, round(heading * lineHeight.tight)),
        ];
      }),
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
      // The marks of CheckBox and RadioButton. In CSS the mark is in the middle of the first line.
      ...Object.entries(switchSizes).flatMap(([step, scale]) => {
        const mark = round(size["4-5"] * scale);
        const line = fontSize[step].small * lineHeight.normal;
        return [
          double(`choice-${step}`, mark),
          thickness(`choice-margin-${step}`, 0, round((Math.max(values.targetSize, line) - mark) / 2), 0, 0),
        ];
      }),
      thickness(
        "choice-content-margin",
        0,
        round(Math.max(0, values.targetSize - fontSize.md.small * lineHeight.normal) / 2),
      ),
      // A small label is in the middle of the same line.
      double("choice-content-height", round(fontSize.md.small * lineHeight.normal)),
      double(
        "choice-gap",
        round(Math.max(0, space[2] - Math.max(0, values.targetSize - fontSize.md.small * lineHeight.normal))),
      ),
      ...Object.entries({ sm: 3, md: 4, lg: 5 }).flatMap(([step, side]) => [
        double(`segment-height-${step}`, control[`height-${step}`] - 2 * space["0-5"] - 2),
        thickness(`segment-padding-${step}`, space[side], control["padding-block-sm"]),
      ]),
      thickness("toggle-padding", space[3], space[1]),
      thickness("toggle-padding-xs", space[2], 0),
      thickness("list-item-padding", space[3], control["padding-block-sm"]),
      thickness("list-item-lines-padding", 0, Math.max(0, space[2] - control["padding-block-sm"])),
      thickness("option-padding", space[3], control["padding-block-md"]),
      thickness("option-group-padding", space[3], space["1-5"]),
      thickness("chip-padding", space[2], Math.max(0, control["padding-block-sm"] - 1)),
      thickness("popup-padding", space[1], space[1]),
      double("line-chip", round(fontSize.sm.small * 1.25)),
      thickness("list-item-leading-margin", 0, 0, space[2], 0),
      thickness("list-item-picture-margin", 0, 0, space[3], 0),
      thickness("list-item-end-margin", space[2], 0, 0, 0),
      thickness("chips-padding", space[1], control["padding-block-sm"]),
      thickness("chips-input-padding", space[2], control["padding-block-md"] / 2),
      double("chips-row-gap", Math.max(space[1], values.targetSize - 18)),
      thickness("swatch-padding", space[1], space[1]),
      // FileUpload. In CSS the drop area is 8rem high.
      double("drop-zone-height", round(8 * 16 * values.scale)),
      thickness("drop-zone-padding", space[5], space[5]),
      thickness("upload-row-padding", space[3], space[2]),
      double("upload-picture", size[10]),
      thickness("upload-picture-margin", 0, 0, space[3], 0),
      thickness("upload-action-padding", space[1], 0),
      thickness("upload-actions-margin", space[2], 0, 0, 0),
      thickness("upload-progress-margin", 0, space[1], 0, 0),
      // The minus and the plus of NumberField. In CSS they are 0.8rem wide.
      double("step-mark", round(0.8 * 16 * values.scale)),
      // Alert, Card, EmptyState, Stat, Progress, Meter, ResponsiveImage, and Timeline
      thickness("alert-padding", space[4], space[3]),
      thickness(
        "alert-icon-margin",
        0,
        round((fontSize.md.small * lineHeight.normal - size["4-5"]) / 2),
        space[3],
        0,
      ),
      thickness("alert-close-margin", round((size[6] - control["height-sm"]) / 2)),
      thickness("card-padding", space[5]),
      thickness("empty-state-padding", space[6], space[10]),
      thickness("stat-meta-margin", 0, space[1], 0, 0),
      thickness("trend-padding", space[2], space["0-5"] / 2),
      double("bar-height", size[5] / 2),
      thickness("caption-margin", 0, space[2], 0, 0),
      thickness("timeline-line-margin", 0, size[6] + space[1], 0, space[1]),
      double("timeline-dot", size[5] / 2),
      // CfPane, CfStatusBar, CfActionBar, CfNavbar, CfPagination, CfTabs, and CfStepper
      thickness("pane-padding", space[3]),
      thickness("pane-bar-padding", space[2], space[2]),
      double("pane-bar-height", control["height-sm"] + 2 * space[2] + 1),
      thickness("pane-title-margin", space[1], 0),
      thickness("status-bar-padding", space[3], 0),
      thickness("action-bar-padding", 0, space[3]),
      thickness("navbar-padding", space[4], space[2]),
      thickness("nav-menu-padding", space[3]),
      thickness("page-padding", space[2], 0),
      thickness("tab-padding", space[4], space[3]),
      thickness("tab-padding-vertical", space[4], space[2]),
      thickness("tabs-padding", 0, space[5]),
      thickness("tabs-padding-vertical", space[5], space[2], 0, space[2]),
      thickness("step-label-margin", 0, space[1], 0, 0),
      thickness("step-side-margin", space[3], 0, 0, space[3]),
      thickness("step-line-margin", size[8] / 2, size[8], 0, 0),
      double("step-height", size[12] + space[3]),
      `    <x:Double x:Key="NavigationViewItemOnLeftMinHeight">${control["height-md"]}</x:Double>`,
      // Menus, ToolTip, Flyout, ContentDialog, CfDrawer, CfToastViewport, CfCommandPalette, and Expander
      double("menu-width", 192 * values.scale),
      thickness("menu-padding", space[2]),
      ...["sm", "md", "lg"].map((step) =>
        thickness(
          `menu-item-padding-${step}`,
          space[{ sm: 2, md: 3, lg: 4 }[step]],
          control[`padding-block-${step}`],
        ),
      ),
      ...["sm", "md", "lg"].map((step) =>
        thickness(`menu-bar-item-padding-${step}`, space[step === "lg" ? 4 : 3], 0),
      ),
      ...["sm", "md", "lg"].map((step) =>
        thickness(`menu-label-padding-${step}`, space[{ sm: 2, md: 3, lg: 4 }[step]], space[1]),
      ),
      thickness("menu-line-margin", 0, space[1]),
      thickness("menu-mark-margin", 0, 0, space[2], 0),
      thickness("menu-icon-margin", fontSize.md.small + space[2], 0, 0, 0),
      thickness("menu-icons-margin", 2 * (fontSize.md.small + space[2]), 0, 0, 0),
      thickness("menu-shortcut-margin", space[2] + space[4], 0, 0, 0),
      thickness("popover-padding", space[4]),
      thickness("tooltip-padding", space[2], space["1-5"]),
      thickness("dialog-padding", space[5]),
      thickness("dialog-close-margin", space[4], 0, 0, 0),
      thickness("dialog-description-margin", 0, space[1], 0, 0),
      thickness("toast-padding", space[4]),
      thickness("toast-margin", space[4]),
      thickness("toast-close-margin", space[4] - space[1], -space[1], -space[1], -space[1]),
      thickness("toast-action-margin", -space[3], 0, 0, 0),
      thickness("palette-padding", space[2]),
      thickness("palette-input-padding", space[3], control["padding-block-md"]),
      thickness("palette-title-padding", space[5], space[3], space[5], 0),
      thickness("palette-list-padding", space[2], 0, space[2], space[2]),
      thickness("palette-item-padding", space[3], space[2]),
      thickness("palette-group-padding", 0, space[2], 0, 0),
      thickness("palette-status-padding", space[4], space[8]),
      thickness("disclosure-padding", 0, space[4]),
      thickness("disclosure-content-margin", 0, 0, 0, space[4]),
      // CfTable
      double("table-line", round(values.table["font-size"] * lineHeight.normal)),
      thickness(
        "table-cell-padding",
        values.table["cell-padding-inline"],
        values.table["cell-padding-block"],
      ),
      thickness(
        "table-sort-margin",
        -space[2],
        round((values.table["font-size"] * lineHeight.normal - 24) / 2),
      ),
      thickness("table-sort-padding", space[2], 0),
      thickness("table-check-margin", 0, round((values.table["font-size"] * lineHeight.normal - 24) / 2)),
      thickness("table-empty-padding", space[4], space[8]),
      // Rows of Cf.ListVariant and CfLog
      thickness("list-row-padding-plain", 0, space[2]),
      thickness("list-row-padding-divided", 0, space[3]),
      thickness("list-row-padding-bordered", space[4], space[3]),
      thickness("list-row-end-margin", space[3], 0, 0, 0),
      thickness("log-padding", 0, space[2]),
      thickness("log-line-padding", space[3], 0),
      // CfProse, CfCodeBlock, CfTerminalCodeBlock, CfTableOfContents, and the cards of posts
      double("prose-line", round(fontSize.md.small * (lineHeight.normal + 0.15))),
      ...["sm", "md", "lg", "xl", "2xl", "3xl"].map((step) =>
        double(`prose-heading-line-${step}`, round(fontSize[step].small * lineHeight.snug)),
      ),
      double("code-block-line", round(fontSize.sm.small * (lineHeight.normal + 0.1))),
      double("code-block-label-line", round(fontSize.xs.small * lineHeight.snug)),
      thickness("code-block-bar-padding", space[4], space["1-5"], space[2], space["1-5"]),
      thickness("code-block-files-margin", 0, -space["1-5"]),
      // The code font puts its text 2 under the middle of a line.
      thickness("code-block-text-margin", space[4], space[4] - 2, space[4], space[4] + 2),
      thickness("code-block-number-margin", space[4], space[4] - 2, 0, space[4] + 2),
      thickness("code-block-copy-padding", space[2], 0),
      thickness("terminal-command-padding", space[4], space[3], space[2], space[3]),
      thickness("terminal-output-padding", space[4], space[3] - 2, space[4], space[3] + 2),
      thickness(
        "terminal-copy-margin",
        0,
        Math.round((fontSize.sm.small * (lineHeight.normal + 0.1) - control["height-xs"]) / 2),
      ),
      ...[space[3], space[6], space[6] + space[3]].map((start, level) =>
        thickness(
          `contents-link-padding-${level}`,
          start,
          round(Math.max(space["1-5"], (values.targetSize - fontSize.sm.small * lineHeight.snug) / 2)),
          space[3],
          round(Math.max(space["1-5"], (values.targetSize - fontSize.sm.small * lineHeight.snug) / 2)),
        ),
      ),
      double("contents-line", round(fontSize.sm.small * lineHeight.snug)),
      thickness("contents-title-margin", 0, 0, 0, space[2]),
      double("post-picture-height", 192 * values.scale),
      // CfLinkPreview, CfAttachmentList, and CfLightbox
      thickness("link-preview-padding", space[3], space[2]),
      thickness("attachment-padding", space[1]),
      thickness("attachment-progress-margin", 0, space[1]),
      thickness("lightbox-padding", space[3]),
      // CfMessageQuote, CfReactions, CfEmojiPicker, CfSticker, CfMessageComposer, and CfChatThread
      thickness("quote-padding", space[3], space["1-5"]),
      thickness("quote-leading-margin", 0, 0, space[2], 0),
      thickness("quote-remove-margin", 0, 0, space[1], 0),
      thickness("reaction-padding", space[2], 0),
      double("reaction-width", 2.5 * fontSize.sm.small),
      double("reaction-icon", 1.25 * fontSize.md.small),
      double("emoji-size", round(22 * values.scale)),
      thickness("emoji-header-padding", space[2], space[1]),
      thickness("emoji-empty-padding", space[3]),
      thickness("sticker-padding", space[2], space[1]),
      thickness("composer-padding", space[1]),
      thickness("composer-header-margin", 0, 0, 0, space[1]),
      thickness("composer-text-padding", space[3], space[1]),
      double("composer-text-height", round(192 * values.scale)),
      thickness("chat-padding", space[5]),
      thickness("chat-padding-narrow", space[3]),
      thickness("chat-bubble-padding", space[4], space[2]),
      thickness("chat-pill-padding", space[3], space[1]),
      `    <CornerRadius x:Key="CfChatPillRadius">${round((fontSize.xs.small * lineHeight.snug) / 2 + space[1])}</CornerRadius>`,
      thickness("chat-button-margin", space[3]),
      // CfAudioPlayer, CfVideoPlayer, and CfVoiceRecorder
      thickness("audio-player-padding", space[2]),
      double("waveform-height", round(28 * values.scale)),
      double("voice-dot", round(0.6 * fontSize.sm.small)),
      thickness("video-bar-margin", space[2], 0, space[2], space[2]),
      thickness("video-bar-padding", space[2], space[1] - 1),
      thickness("video-text-margin", space[4], space[3]),
      thickness("video-text-padding", space[2], space[1]),
      double("video-volume-width", round(96 * values.scale)),
      double("video-start-width", round(52 * values.scale)),
      double("video-start-height", round(60 * values.scale)),
      `    <CornerRadius x:Key="CfChatEndRadius">${control["height-md"] / 2}</CornerRadius>`,
      `    <CornerRadius x:Key="CfComposerFocusRadius">${values.radius.xl + focus.width + focus.offset}</CornerRadius>`,
      double("tree-toggle", space[1] + size[5]),
      double("tree-glyph", round(12 * values.scale)),
      thickness("tree-row-padding", space[1], 0),
      thickness("rename-padding", space[1], 0),
      double("slider-value-width", round(fontSize.md.small * 1.2)),
      thickness("summary-padding", space[4], space[3]),
      // Textarea. In CSS the heights are 5, 7, and 9rem.
      ...Object.entries({ sm: [5, space[1]], md: [7, space[2]], lg: [9, space[3]] }).flatMap(
        ([step, [height, block]]) => [
          double(`textarea-height-${step}`, round(height * 16 * values.scale)),
          thickness(`textarea-padding-${step}`, space[3], block),
        ],
      ),
      thickness("input-leading-margin", space[3], 0, space[2] - space[3], 0),
      thickness("input-trailing-margin", space[2] - space[3], 0, space[3], 0),
      thickness("field-label-margin", 0, 0, 0, space["1-5"]),
      thickness("field-message-margin", 0, space["1-5"], 0, 0),
      // CfBadgeMark, with an outline of 2
      double("badge-outline", size["4-5"] + 4),
      double("badge-dot", round(10 * values.scale) + 4),
      double("badge-font", round(Math.max(10, 11 * values.scale))),
      thickness("badge-padding", round((size["4-5"] - 8) / 2), 0),
      `    <CornerRadius x:Key="CfBadgeRadius">${round((size["4-5"] + 4) / 2)}</CornerRadius>`,
      // CfCode. The line height is the natural one, so the block padding is smaller than in CSS.
      double("font-code", round(fontSize.md.small * 0.9)),
      thickness("code-padding", space[1], space["0-5"] / 2),
      thickness(
        "code-click-padding",
        space[1],
        space["0-5"] / 2,
        space["1-5"] + fontSize.md.small + 2,
        space["0-5"] / 2,
      ),
      thickness("container-margin", space[4], 0),
      thickness("counter-margin", space[2], space["1-5"], 0, 0),
      thickness("section-padding", space[6]),
      double("section-text-width", 38 * fontSize.md.small),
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
      ...["Pre", "Post"].map(
        (side) =>
          `    <GridLength x:Key="Slider${side}ContentMargin">${(control["height-md"] - 4) / 2}</GridLength>`,
      ),
      `    <x:Double x:Key="SliderHorizontalHeight">${control["height-md"]}</x:Double>`,
      `    <x:Double x:Key="SliderVerticalWidth">${control["height-md"]}</x:Double>`,
      `    <x:Double x:Key="TextControlThemeMinHeight">${control["height-md"]}</x:Double>`,
    ].join("\n"),
  );
}

const setter = (property, value) => `        <Setter Property="${property}" Value="${value}" />`;
const theme = (key) => `{ThemeResource ${key}}`;
const style = (key, target, base, setters) =>
  `    <Style x:Key="${key}" BasedOn="{StaticResource ${base}}" TargetType="${target}">
${setters.join("\n")}
    </Style>`;

/**
 * The styles of the buttons: CfButton[variant][size]Style and CfIconButton[variant][size]Style. The templates and the
 * base styles are in Style.Cofob.xaml and Style.System.xaml. In the system style, CfButton has the template of WinUI,
 * and CfAnyButton has the same look for a HyperlinkButton or a ToggleButton.
 */
function buttonStyles(system, tokens) {
  const brushes = (variant) => {
    const key = (part) => theme(`CfButton${pascal(variant)}${part}Brush`);
    const winuiName = { primary: "AccentButton", secondary: "Button" }[variant];
    if (system && winuiName) {
      const own = (part) => theme(`${winuiName}${part}`);
      return [
        setter("Background", own("Background")),
        setter("Foreground", own("Foreground")),
        setter("BorderBrush", own("BorderBrush")),
        setter("cf:CfTemplate.HoverBackground", own("BackgroundPointerOver")),
        setter("cf:CfTemplate.PressedBackground", own("BackgroundPressed")),
        setter("cf:CfTemplate.DisabledBackground", own("BackgroundDisabled")),
        // The resource AccentButtonForegroundDisabled is a color, which only the properties of WinUI take as a brush.
        setter(
          "cf:CfTemplate.DisabledForeground",
          winuiName === "AccentButton"
            ? theme("TextOnAccentFillColorDisabledBrush")
            : own("ForegroundDisabled"),
        ),
      ];
    }
    return [
      setter("Background", key("Background")),
      setter("Foreground", key("Foreground")),
      setter("BorderBrush", key("Border")),
      setter("cf:CfTemplate.HoverBackground", key("Hover")),
      ...(system ? [setter("cf:CfTemplate.PressedBackground", key("Hover"))] : []),
      setter("cf:CfTemplate.DisabledBackground", key("DisabledBackground")),
      setter("cf:CfTemplate.DisabledForeground", key("Disabled")),
      ...(variant === "link"
        ? [
            setter("MinHeight", 0),
            setter("Padding", 0),
            setter("BorderThickness", 0),
            setter("Template", "{StaticResource CfButtonLinkTemplate}"),
          ]
        : []),
    ];
  };
  const text = (step, link) => [
    ...(link
      ? []
      : [
          setter("MinHeight", theme(`CfControlHeight${step}`)),
          setter("Padding", theme(`CfButtonPadding${step}`)),
        ]),
    setter("FontSize", theme(`CfFont${step}`)),
  ];
  const square = (step) => [
    ...["Width", "MinWidth", "MinHeight"].map((name) => setter(name, theme(`CfControlHeight${step}`))),
    ...(step === "Xs"
      ? [setter("CornerRadius", theme("CfRadiusSm")), setter("FontSize", theme("CfFontXs"))]
      : []),
    ...(step === "Sm" || step === "Lg" ? [setter("FontSize", theme(`CfFont${step}`))] : []),
  ];
  const lines = Object.keys(buttons).flatMap((variant) => {
    const name = pascal(variant);
    const any = system ? `CfAnyButton${name}` : `CfButton${name}`;
    const icon = `CfIconButton${name}`;
    const own = system && { primary: "AccentButtonStyle", secondary: "DefaultButtonStyle" }[variant];
    return [
      style(`${any}MdStyle`, "ButtonBase", "CfButtonBaseStyle", brushes(variant)),
      ...["Sm", "Lg"].map((step) =>
        style(`${any}${step}Style`, "ButtonBase", `${any}MdStyle`, text(step, variant === "link")),
      ),
      ...(system
        ? ["Md", "Sm", "Lg"].map((step) =>
            own
              ? style(`CfButton${name}${step}Style`, "Button", own, [
                  ...text(step, false),
                  setter("ContentTemplate", "{StaticResource CfButtonContentTemplate}"),
                ])
              : style(`CfButton${name}${step}Style`, "ButtonBase", `${any}${step}Style`, []),
          )
        : []),
      ...(variant === "link"
        ? []
        : ["Md", "Xs", "Sm", "Lg"].map((step) =>
            style(
              `${icon}${step}Style`,
              "ButtonBase",
              step === "Md" ? "CfIconButtonBaseStyle" : `${icon}MdStyle`,
              [...(step === "Md" ? brushes(variant) : []), ...square(step)],
            ),
          )),
    ];
  });
  const ownBrushes = (theme) =>
    Object.entries(cofobBrushes).map(([name, mapping]) => brush(name, mix(tokens.themes[theme], mapping)));
  const own = system
    ? []
    : [themes({ Light: ownBrushes("light"), Default: ownBrushes("dark"), HighContrast: [] })];
  return `<!-- ${notice} -->
<ResourceDictionary
    xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation"
    xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"
    xmlns:cf="using:Cofob.DesignSystem">
${[...own, ...lines].join("\n")}
    <Style BasedOn="{StaticResource CfButtonPrimaryMdStyle}" TargetType="Button" />
</ResourceDictionary>
`;
}

export function emitWindows(tokens) {
  const values = constants(tokens).map(([name, value]) =>
    name.startsWith("font-weight")
      ? `    <FontWeight x:Key="Cf${pascal(name)}">${value}</FontWeight>`
      : double(name, value),
  );
  return {
    [`${directory}/Themes/Tokens.xaml`]: dictionary([tokenColors(tokens), ...values].join("\n")),
    [`${directory}/Themes/Buttons.Cofob.xaml`]: buttonStyles(false, tokens),
    [`${directory}/Themes/Buttons.System.xaml`]: buttonStyles(true, tokens),
    [`${directory}/CfColor.cs`]: `// ${notice}
namespace Cofob.DesignSystem;

/// <summary>The color tokens, for <see cref="CfResources.SetBrush"/>.</summary>
public enum CfColor
{
${Object.keys(tokens.themes.light)
  .map((name) => `    /// <summary>The token ${name}.</summary>\n    ${pascal(name)},`)
  .join("\n\n")}
}
`,
    [`${directory}/Themes/SystemColors.xaml`]: dictionary(systemColors(tokens)),
    ...Object.fromEntries(
      Object.entries(tokens.density).map(([step, stepValues]) => [
        `${directory}/Themes/Density.${pascal(step)}.xaml`,
        density(stepValues),
      ]),
    ),
  };
}
