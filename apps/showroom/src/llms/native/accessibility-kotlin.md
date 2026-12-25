## Keyboard

- Tab goes through the controls in the order of the layout.
- Dialog and Drawer keep the focus inside. When a Dialog, Drawer, Popover, or DropdownMenu closes, the focus returns to the control that opened it.
- Escape closes them, as the back gesture does.
- The arrow keys move through the entries of a DropdownMenu and through a Tree.
- A context menu also opens with the menu key.

## Touch

Each control has a touch target of at least 48 dp, also in the density `Dense`. It can be larger than the control looks.

## Settings of the system

The components follow the motion, contrast, and font size settings of the system.

## Screen readers

The tests check names, roles, states, touch targets, and contrast with the Accessibility Test Framework of Android. Nobody tried the components with TalkBack yet, so do that with your app.
