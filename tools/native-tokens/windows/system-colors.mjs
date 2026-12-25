// Maps the colors of WinUI to the design tokens. "token 0.5" is a token with half of its opacity.
// Every color of WinUI must be here, in `kept`, or in `brushes`: a new version can then not add one unseen.

/** Colors and brushes that keep the value of WinUI. */
export const kept = [
  /^SystemChrome(Black|White|Gray)/u, // text and controls on media
  /^SystemReveal/u,
  /^SystemControlTransparentColor$/u,
  /Transparent$/u,
  /^ControlOnImage/u,
  /WhenOnImage$|AAFillOnImage$/u,
  /^SystemColor/u,
];

export const colors = {
  SolidBackgroundFillColorBase: "canvas",
  SolidBackgroundFillColorBaseAlt: "surface-muted",
  SolidBackgroundFillColorSecondary: "surface",
  SolidBackgroundFillColorTertiary: "surface",
  SolidBackgroundFillColorQuarternary: "surface-raised",
  SolidBackgroundFillColorQuinary: "surface-raised",
  SolidBackgroundFillColorSenary: "surface-raised",
  SystemAltHighColor: "canvas",
  SystemAltMediumHighColor: "canvas 0.8",
  SystemAltMediumColor: "canvas 0.6",
  SystemAltMediumLowColor: "canvas 0.4",
  SystemAltLowColor: "canvas 0.2",
  SystemBaseHighColor: "text",
  SystemBaseMediumHighColor: "text",
  SystemBaseMediumColor: "text-muted",
  SystemBaseMediumLowColor: "text-subtle",
  SystemBaseLowColor: "border",
  SystemChromeAltLowColor: "text",
  SystemChromeAltMediumHighColor: "surface-raised 0.8",
  SystemChromeAltHighColor: "surface-raised",
  SystemChromeDisabledHighColor: "border",
  SystemChromeDisabledLowColor: "text-subtle",
  SystemChromeHighColor: "border-strong",
  SystemChromeMediumHighColor: "surface-muted",
  SystemChromeMediumColor: "surface-muted",
  SystemChromeMediumLowColor: "surface",
  SystemChromeLowColor: "surface",
  SystemListLowColor: "surface-muted",
  SystemListMediumColor: "border",
  SystemErrorTextColor: "danger",
  SystemControlErrorBackgroundColor: "danger-surface",
  TextFillColorPrimary: "text",
  TextFillColorSecondary: "text-muted",
  TextFillColorTertiary: "text-subtle",
  TextFillColorDisabled: "text 0.55",
  TemporaryTextFillColorDisabled: "text 0.55",
  TextFillColorInverse: "text-inverse",
  AccentTextFillColorDisabled: "text 0.55",
  TextOnAccentFillColorDefault: "accent-contrast",
  TextOnAccentFillColorPrimary: "accent-contrast",
  TextOnAccentFillColorSecondary: "accent-contrast",
  TextOnAccentFillColorDisabled: "accent-contrast 0.55",
  TextOnAccentFillColorSelectedText: "accent-solid-contrast",
  TextOnAccentAAFillColorPrimary: "accent-contrast",
  TextOnAccentAAFillColorSecondary: "accent-contrast",
  TextOnAccentAAFillColorDisabled: "accent-contrast 0.55",
  ControlFillColorDefault: "surface-raised",
  ControlFillColorSecondary: "surface-muted",
  ControlFillColorTertiary: "border",
  ControlFillColorQuarternary: "surface-muted",
  ControlFillColorDisabled: "surface-muted",
  ControlFillColorInputActive: "surface-raised",
  ControlStrongFillColorDefault: "text-subtle",
  ControlStrongFillColorDisabled: "text-subtle 0.55",
  ControlAAFillColorDefault: "text-subtle",
  ControlAAFillColorDisabled: "text-subtle 0.55",
  ControlSolidFillColorDefault: "surface-raised",
  // On the canvas it is surface-muted. A menu has the acrylic of Windows, which is lighter than surface-muted in dark.
  SubtleFillColorSecondary: { light: "text-strong 0.048", dark: "text-strong 0.125" },
  SubtleFillColorTertiary: "border",
  SubtleFillColorDisabled: "surface-muted 0",
  ControlAltFillColorSecondary: "surface-muted",
  ControlAltFillColorTertiary: "border",
  ControlAltFillColorQuarternary: "border",
  ControlAltFillColorDisabled: "surface-muted 0",
  AccentFillColorDisabled: "accent 0.55",
  AccentAAFillColorDisabled: "accent 0.55",
  ControlStrokeColorDefault: "border",
  ControlStrokeColorSecondary: "border",
  ControlStrokeColorOnAccentDefault: "accent 0",
  ControlStrokeColorOnAccentSecondary: "accent 0",
  ControlStrokeColorOnAccentTertiary: "accent-contrast 0.28",
  ControlStrokeColorOnAccentDisabled: "accent 0",
  CardStrokeColorDefault: "border",
  CardStrokeColorDefaultSolid: "border",
  ControlStrongStrokeColorDefault: "border-strong",
  ControlStrongStrokeColorDisabled: "border",
  ControlAAStrokeColorDefault: "border-strong",
  ControlAAStrokeColorDisabled: "border",
  SurfaceStrokeColorDefault: "border",
  SurfaceStrokeColorFlyout: "border",
  SurfaceStrokeColorInverse: "border",
  DividerStrokeColorDefault: "border",
  FocusStrokeColorOuter: "focus",
  FocusStrokeColorInner: "canvas",
  CardBackgroundFillColorDefault: "surface-raised",
  CardBackgroundFillColorSecondary: "surface",
  CardBackgroundFillColorTertiary: "surface-raised",
  SmokeFillColorDefault: "overlay",
  LayerFillColorDefault: "surface",
  LayerFillColorAlt: "surface-raised",
  LayerOnAcrylicFillColorDefault: "surface-raised 0.5",
  LayerOnAccentAcrylicFillColorDefault: "surface-raised 0.5",
  LayerOnMicaBaseAltFillColorDefault: "surface-raised",
  LayerOnMicaBaseAltFillColorSecondary: "surface-muted",
  LayerOnMicaBaseAltFillColorTertiary: "surface",
  SystemFillColorSuccess: "success",
  SystemFillColorCaution: "warning",
  SystemFillColorCritical: "danger",
  SystemFillColorNeutral: "text-subtle",
  SystemFillColorSolidNeutral: "text-subtle",
  SystemFillColorAttentionBackground: "info-surface",
  SystemFillColorSuccessBackground: "success-surface",
  SystemFillColorCautionBackground: "warning-surface",
  SystemFillColorCriticalBackground: "danger-surface",
  SystemFillColorNeutralBackground: "surface-muted",
  SystemFillColorSolidAttentionBackground: "info-surface",
  SystemFillColorSolidNeutralBackground: "surface-muted",
};

/** Colors that Windows sets from the accent of the user. generic.xaml reads them but does not define them. */
export const accents = {
  SystemAccentColor: "accent",
  SystemAccentColorLight1: "accent",
  SystemAccentColorLight2: "accent",
  SystemAccentColorLight3: "accent",
  SystemAccentColorDark1: "accent",
  SystemAccentColorDark2: "accent",
  SystemAccentColorDark3: "accent",
};

/** Brushes that one color cannot describe: gradients, and accents that differ only in opacity. */
export const brushes = {
  AccentFillColorSecondaryBrush: "accent-hover",
  AccentFillColorTertiaryBrush: "accent-active",
  AccentAAFillColorSecondaryBrush: "accent-hover",
  AccentAAFillColorTertiaryBrush: "accent-active",
  AccentTextFillColorSecondaryBrush: "accent-hover",
  AccentTextFillColorTertiaryBrush: "accent-active",
  AccentFillColorSelectedTextBackgroundBrush: "accent-solid",
  ControlElevationBorderBrush: "border",
  CircleElevationBorderBrush: "border",
  AccentControlElevationBorderBrush: "accent 0",
  TextControlElevationBorderBrush: "border-strong",
  TextControlElevationBorderFocusedBrush: "focus",
  TabViewSelectedItemBorderBrush: "border",
};

/** The system color of a token in a contrast theme. The first match wins. */
export const contrast = [
  [/^(accent|accent-hover|accent-active|accent-solid|accent-solid-hover|marker)$/u, "Highlight"],
  [/^(accent-contrast|accent-solid-contrast|marker-contrast)$/u, "HighlightText"],
  [/^danger-(solid|solid-hover)$/u, "ButtonFace"],
  [/^danger-contrast$/u, "ButtonText"],
  [/^(surface-inverse)$/u, "WindowText"],
  [/^(text-inverse)$/u, "Window"],
  [
    /^(canvas|surface.*|accent-soft.*|chat-canvas|table-header|.*-surface|terminal-background-.*)$/u,
    "Window",
  ],
  [/^(chat-dot.*)$/u, "Window"],
  [/./u, "WindowText"],
];

const contrastButton = { border: "ButtonText", disabled: "GrayText" };

/** The brushes of the Button variants: a token for the light and dark theme, a system color for contrast themes. */
export const buttons = {
  primary: {
    tokens: {
      background: "accent",
      hover: "accent-hover",
      foreground: "accent-contrast",
      border: "accent 0",
    },
    contrast: { ...contrastButton, background: "Highlight", hover: "Highlight", foreground: "HighlightText" },
  },
  secondary: {
    tokens: {
      background: "surface-raised",
      hover: "surface-muted",
      foreground: "text-strong",
      border: "border",
    },
    contrast: { ...contrastButton, background: "ButtonFace", hover: "ButtonFace", foreground: "ButtonText" },
  },
  ghost: {
    tokens: { background: "accent-soft 0", hover: "accent-soft", foreground: "accent", border: "accent 0" },
    contrast: { ...contrastButton, background: "ButtonFace", hover: "ButtonFace", foreground: "ButtonText" },
  },
  // The hover color of a link is the color of its text.
  link: {
    tokens: {
      background: "accent-soft 0",
      hover: "accent-hover",
      foreground: "accent",
      border: "accent 0",
    },
    contrast: {
      border: "Window",
      disabled: "GrayText",
      background: "Window",
      hover: "Hotlight",
      foreground: "Hotlight",
    },
  },
  danger: {
    tokens: {
      background: "danger-solid",
      hover: "danger-solid-hover",
      foreground: "danger-contrast",
      border: "accent 0",
    },
    contrast: { ...contrastButton, background: "ButtonFace", hover: "ButtonFace", foreground: "ButtonText" },
  },
};

/**
 * Brushes of single WinUI controls that only the cofob look changes. In a contrast theme the controls keep the brushes
 * of WinUI.
 */
export const cofobBrushes = {
  NavigationViewContentBackground: "canvas 0",
  NavigationViewContentGridBorderBrush: "border",
  NavigationViewItemBackgroundPointerOver: "surface-muted",
  NavigationViewItemBackgroundPressed: "surface-muted",
  NavigationViewItemBackgroundSelected: "accent-soft",
  NavigationViewItemBackgroundSelectedPointerOver: "accent-soft",
  NavigationViewItemBackgroundSelectedPressed: "accent-soft",
  NavigationViewItemForeground: "text",
  NavigationViewItemForegroundPointerOver: "text",
  NavigationViewItemForegroundPressed: "text",
  NavigationViewItemForegroundSelected: "accent",
  NavigationViewItemForegroundSelectedPointerOver: "accent",
  NavigationViewItemForegroundSelectedPressed: "accent",
  NavigationViewItemHeaderForeground: "text-muted",
  NavigationViewSelectionIndicatorForeground: "accent 0",
};
