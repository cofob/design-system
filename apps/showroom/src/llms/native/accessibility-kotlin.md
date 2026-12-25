## Keyboard

- Tab goes through the controls in the order of the layout.
- Dialog and Drawer keep the focus inside. When a Dialog, Drawer, Popover, or DropdownMenu closes, the focus returns to the control that opened it. The drawer of a Sidebar does the same.
- Escape closes them, as the back gesture does.
- In a DropdownMenu, a ContextMenu, and a Select, the up and down keys, Home, End, and the first letters of an entry move the focus. In the menus, the right key opens a submenu, and the left key closes it.
- A ContextMenu opens with a long press, a right click, or the menu key.
- The arrow keys move through a Tree.

## Touch

Each control has a touch target of at least 48 dp, also in the density `Dense`. It can be larger than the control looks.

## Settings of the system

The components follow the motion, contrast, and font size settings of the system.

## Screen readers

The tests check names, roles, states, touch targets, and contrast with the Accessibility Test Framework of Android. Nobody tried the components with TalkBack yet, so do that with your app.
