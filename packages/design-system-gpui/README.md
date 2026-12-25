# cofob design system for gpui

```rust
use cofob_design_system::{Button, open_window};

gpui_kit::platform::application().run(|cx| {
    cofob_design_system::init(cx);
    open_window(WindowOptions::default(), cx, |_, cx| cx.new(|_| App)).detach();
});
```

An application also needs `gpui` 0.3 and `gpui-kit` 1.1.

On Linux, a finished application needs `libxkbcommon-x11` and a driver for Vulkan or OpenGL. On Debian and Ubuntu, these
are the packages `libxkbcommon-x11-0` and `mesa-vulkan-drivers`. Emoji need a font with colors, for example the package
`fonts-noto-color-emoji`. The few emoji that DejaVu Sans has stay without color if this font is installed too.

Use `open_window` and not `cx.open_window`. It adds the theme, the focus order, and the layer for dialogs and menus.

The font is Manrope, under the OFL. It has no italic, so the italic fonts here are made from the upright fonts.

Pictures can come from bytes, from files, or from a URL. For URLs, the application sets an HTTP client with
`cx.set_http_client`. The media of the stickers is at `https://sticks.cfb.wtf`. Animated stickers use the WebP files.

Large text grows with the width of the window between 320 and 1200 pixels. Controls keep their size.

## Values and focus

Dates are texts such as `2026-08-10`, times are texts such as `09:30`, and colors are texts such as `#0ea5e9`. An empty
text is an empty field.

A control with an identifier takes the focus from `focus_handle`. Use it for the errors of a `Form`. A control with a
state, such as `TextField`, has the handle in the state.

The file dialog of the system cannot show only some types. `FileUpload` checks the files after the selection.

## Markdown

The `Markdown` component needs the feature `markdown`. The package has no code highlighter. `CodeBlock::tokens`
takes the colors of the code, and `Markdown::highlight` takes a function that returns them.

The value of a `RichTextEditor` is Markdown. The marks stay visible, and headings have the size of the text. There are
no tables, pictures, or task boxes. They stay as text.

## Media

The package plays no audio and no video, and it does not use the microphone. `AudioPlayer` and `VoiceRecorder` show the
state that the application gives them. `VideoPlayer` opens the player of the system.

## Long lists

`List`, `Table`, `Tree`, and `Log` with a `max_height` render only the visible rows if there are more than 200.
`List` and `Table` then need their rows as a function: `rows(count, |index, window, cx| ...)`.

## Menu bar

On macOS, `MenuBar` is the menu bar of the system and takes no space in the window. Use one for each window.

## Accessibility

gpui 0.3 has no states for a required and an invalid control. The accessible name says them, for example
"Email, required, Enter an address." A screen reader cannot list the invalid controls of a form.

The name also has the other texts that gpui cannot give: the formatted value of a Slider, and the unit of a NumberField.

gpui does not report the contrast and the motion settings of the system. Call `Theme::set_high_contrast` and
`cx.set_reduce_motion`.

## Gallery

The gallery shows the documentation and all components. Its texts are in `gallery/docs.json`, which
`npm run docs:native` writes and which is not in Git. Without this file, the gallery shows only the examples.

```sh
npm run docs:native
cargo run -p cofob-design-system-gallery
```

The arguments are the page, the color mode, and the density: `button dark dense`. The other pages are `start`,
`installation`, `rules`, `foundations`, and `accessibility`. Without a page, the last one opens.

## Tests

```sh
npm run docs:native
cargo test --workspace
```

The screenshot test compares images only on Linux with the software renderer. Use the image and the packages of the
`gpui` job in `.github/workflows/native.yml`. `UPDATE_SCREENSHOTS=1` stores new images.

To show a window on Linux with the software renderer, use Mesa 25 or newer. Mesa 22 shows an empty window.
