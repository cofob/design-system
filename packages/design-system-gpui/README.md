# cofob design system for gpui

```rust
use cofob_design_system::{Button, open_window};

gpui_kit::platform::application().run(|cx| {
    cofob_design_system::init(cx);
    open_window(WindowOptions::default(), cx, |_, cx| cx.new(|_| App)).detach();
});
```

Use `open_window` and not `cx.open_window`. It adds the theme, the focus order, and the layer for dialogs and menus.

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
