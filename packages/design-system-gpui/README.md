# cofob design system for gpui

```rust
use cofob_design_system::{Button, open_window};

gpui_kit::platform::application().run(|cx| {
    cofob_design_system::init(cx);
    open_window(WindowOptions::default(), cx, |_, cx| cx.new(|_| App)).detach();
});
```

Use `open_window` and not `cx.open_window`. It adds the theme, the focus order, and the layer for dialogs and menus.

Large text grows with the width of the window between 320 and 1200 pixels. Controls keep their size.

## Accessibility

gpui 0.3 has no states for a required and an invalid control. The accessible name says them, for example
"Email, required, Enter an address." A screen reader cannot list the invalid controls of a form.

gpui does not report the contrast setting of the system. Call `Theme::set_high_contrast`.

## Gallery

```sh
cargo run -p cofob-design-system-gallery -- button dark dense
```

## Tests

```sh
cargo test --workspace
```

The screenshot test compares images only on Linux with the software renderer. Use the image and the packages of the
`gpui` job in `.github/workflows/native.yml`. `UPDATE_SCREENSHOTS=1` stores new images.

To show a window on Linux with the software renderer, use Mesa 25 or newer. Mesa 22 shows an empty window.
