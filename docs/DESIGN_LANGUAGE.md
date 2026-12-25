# Design language

The system is minimal. Add an element only if the page does not work without it.

## Rules

- Titles are literal: "Installation", "Sizes", "Delete project". No slogans.
- No small label above a heading.
- No decorative icons, badges, gradients, or shadows.
- One primary button for each view.
- The blue marker (`BlueLine`) marks one title on a page.
- Prefer native HTML elements to custom behavior.

## Tokens

Public custom properties use `--cf-*`. Use semantic tokens such as `--cf-color-surface`, `--cf-color-text-muted`, and `--cf-color-accent`, not the zinc and sky palette steps.

Tokens exist for color, fonts, type sizes, spacing, radii, shadows, motion, control sizes, layout widths, and z-index. The themes change the values, not the selectors.

## Typography

The font is Manrope. Use muted text only for secondary data, such as dates. Use `Prose` for articles and rendered Markdown.

## Color and theme

The colors are zinc and sky blue. Blue marks links, the selected item, and focus. Both themes meet WCAG 2.2 AA. Do not show a state with color alone, and do not invert images.

The theme preference is `light`, `dark`, or `system`, stored under `cf-theme`. `ThemeScript` applies it before paint, `ThemeProvider` keeps it current, and CSS uses `prefers-color-scheme` without JavaScript.

## Shape, spacing, and motion

- Controls have medium radii and surfaces have large radii. Tags, badges, and avatars are round.
- Use `Stack`, `Inline`, `Grid`, `Container`, and `Section`, not margins.
- Motion explains a state change and takes 150 to 240 ms. With reduced motion, the state changes without movement.
- Keep the focus outline visible on all surfaces.

## Native platforms

- The style `cofob` has the look of the web. The style `system` has the controls of the platform with the colors and the font of the design system.
- The behavior is the one of the platform in both styles: keyboard, focus, scrolling, menus, dialogs, and touch targets.
- The names, the examples, and the texts are the ones of the web components.
- The default density is `compact` on computers and `comfortable` on touch devices.

## Text

- Labels are short and literal. A link names its destination.
- An alert says what happened and what to do.
- An empty state says what is missing and gives the next action.
- Alternative text describes the image in context. Decorative images have empty alternative text.
