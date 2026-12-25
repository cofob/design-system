## Keyboard

- Tab goes through the controls. `open_window` sets the order.
- Dialog and Drawer keep the focus inside and return it to the control that opened them.
- DropdownMenu, Tabs, List, and Tree use the arrow keys, Home, and End.
- Escape closes Dialog, Drawer, Popover, and DropdownMenu.

## Settings of the system

gpui does not report contrast and motion. Use `Theme::set_high_contrast` and `cx.set_reduce_motion`.

## Screen readers

gpui has no state for a required and an invalid control. The name of the control says it, for example "Email, required, Enter an address."
