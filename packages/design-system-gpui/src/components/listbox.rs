use std::rc::Rc;

use gpui::{
    AnyElement, App, CursorStyle, ElementId, FocusHandle, FontWeight, InteractiveElement as _,
    IntoElement, KeyDownEvent, ParentElement as _, RenderOnce, Role, SharedString,
    StatefulInteractiveElement as _, Styled as _, Window, div, prelude::FluentBuilder as _, px,
    relative, transparent_black,
};
use gpui_kit::base::{A11yDisabledExt as _, TestSupportExt as _};

use crate::{
    Icon,
    components::{
        checkbox_group::ValuesHandler,
        context_menu::{RowEntries, RowMenu, RowSelectHandler, is_menu_key},
        menu::MenuEntry,
        radio_group::{ValueHandler, option_id},
        rows::{Row, RowsMemory, Selecting},
        text_flow::TextPart,
        value::value,
    },
    focus_ring::focus_visible,
    theme::{Theme, color, length, tabular_numbers},
    tokens::FONT_WEIGHT_SEMIBOLD,
};

/// An option of a [`Listbox`]. A pair of an identifier and a label is an item too.
pub struct ListboxItem {
    id: SharedString,
    label: SharedString,
    description: Option<TextPart>,
    meta: Option<SharedString>,
    meta_icon: Option<(Icon, SharedString)>,
    leading: Option<AnyElement>,
    trailing: Option<AnyElement>,
    trailing_label: Option<SharedString>,
    muted: bool,
    disabled: bool,
}

impl ListboxItem {
    pub fn new(id: impl Into<SharedString>, label: impl Into<SharedString>) -> Self {
        Self {
            id: id.into(),
            label: label.into(),
            description: None,
            meta: None,
            meta_icon: None,
            leading: None,
            trailing: None,
            trailing_label: None,
            muted: false,
            disabled: false,
        }
    }

    /// Text below the label. A [`crate::Highlight`] shows the matches of a search.
    pub fn description(mut self, description: impl Into<TextPart>) -> Self {
        self.description = Some(description.into());
        self
    }

    /// Short text next to the label, such as a time. The option then has two lines that do not wrap.
    pub fn meta(mut self, meta: impl Into<SharedString>) -> Self {
        self.meta = Some(meta.into());
        self
    }

    /// An icon before the meta text, for example that a message is read. The label is its text for screen readers.
    pub fn meta_icon(mut self, icon: Icon, label: impl Into<SharedString>) -> Self {
        self.meta_icon = Some((icon, label.into()));
        self
    }

    /// An element before the label, such as an icon.
    pub fn leading(mut self, leading: impl IntoElement) -> Self {
        self.leading = Some(leading.into_any_element());
        self
    }

    /// An element at the end of the option.
    pub fn trailing(mut self, trailing: impl IntoElement) -> Self {
        self.trailing = Some(trailing.into_any_element());
        self
    }

    /// The text of the element at the end for screen readers, for example "2 new messages".
    pub fn trailing_label(mut self, label: impl Into<SharedString>) -> Self {
        self.trailing_label = Some(label.into());
        self
    }

    /// Makes the option less visible.
    pub fn muted(mut self, muted: bool) -> Self {
        self.muted = muted;
        self
    }

    pub fn disabled(mut self, disabled: bool) -> Self {
        self.disabled = disabled;
        self
    }
}

impl<I: Into<SharedString>, L: Into<SharedString>> From<(I, L)> for ListboxItem {
    fn from((id, label): (I, L)) -> Self {
        Self::new(id, label)
    }
}

/// A visible list of options. The selection follows the arrow keys.
#[derive(IntoElement)]
pub struct Listbox {
    id: ElementId,
    label: SharedString,
    items: Vec<ListboxItem>,
    value: Option<Vec<SharedString>>,
    default_value: Vec<SharedString>,
    multiple: bool,
    typeahead: bool,
    on_value_change: Option<ValuesHandler>,
    on_open: Option<ValueHandler>,
    open_on_click: bool,
    menu: Option<RowEntries<SharedString>>,
    on_menu_select: Option<RowSelectHandler<SharedString>>,
}

impl Listbox {
    /// The label is the name of the list for screen readers.
    pub fn new(id: impl Into<ElementId>, label: impl Into<SharedString>) -> Self {
        Self {
            id: id.into(),
            label: label.into(),
            items: Vec::new(),
            value: None,
            default_value: Vec::new(),
            multiple: false,
            typeahead: true,
            on_value_change: None,
            on_open: None,
            open_on_click: false,
            menu: None,
            on_menu_select: None,
        }
    }

    pub fn items<T: Into<ListboxItem>>(mut self, items: impl IntoIterator<Item = T>) -> Self {
        self.items = items.into_iter().map(Into::into).collect();
        self
    }

    /// Sets the selected options from outside. Update them in [`Listbox::on_value_change`].
    pub fn value<T: Into<SharedString>>(mut self, value: impl IntoIterator<Item = T>) -> Self {
        self.value = Some(value.into_iter().map(Into::into).collect());
        self
    }

    /// The first selected options, when the list keeps them.
    pub fn default_value<T: Into<SharedString>>(
        mut self,
        value: impl IntoIterator<Item = T>,
    ) -> Self {
        self.default_value = value.into_iter().map(Into::into).collect();
        self
    }

    /// Allows several selected options, with Shift and with Ctrl or Command.
    pub fn multiple(mut self, multiple: bool) -> Self {
        self.multiple = multiple;
        self
    }

    /// Whether letters move to an option. Turn it off to use them as shortcuts.
    pub fn typeahead(mut self, typeahead: bool) -> Self {
        self.typeahead = typeahead;
        self
    }

    pub fn on_value_change(
        mut self,
        handler: impl Fn(&[SharedString], &mut Window, &mut App) + 'static,
    ) -> Self {
        self.on_value_change = Some(Rc::new(handler));
        self
    }

    /// Runs after Enter or a double click, see [`Listbox::open_on_click`].
    pub fn on_open(
        mut self,
        handler: impl Fn(&SharedString, &mut Window, &mut App) + 'static,
    ) -> Self {
        self.on_open = Some(Rc::new(handler));
        self
    }

    /// One click opens an option, for example a chat or a result of a search.
    pub fn open_on_click(mut self, open_on_click: bool) -> Self {
        self.open_on_click = open_on_click;
        self
    }

    /// The items of the menu of an option. The right button, the menu key, and Shift+F10 open it.
    pub fn menu(
        mut self,
        entries: impl Fn(&SharedString, &App) -> Vec<MenuEntry> + 'static,
    ) -> Self {
        self.menu = Some(Rc::new(entries));
        self
    }

    /// Gets the option and the selected item of its menu.
    pub fn on_menu_select(
        mut self,
        handler: impl Fn(&SharedString, &SharedString, &mut Window, &mut App) + 'static,
    ) -> Self {
        self.on_menu_select = Some(Rc::new(handler));
        self
    }
}

struct ListboxState {
    memory: RowsMemory,
    focus: FocusHandle,
}

impl RenderOnce for Listbox {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let theme = Theme::current(window, cx);
        let (palette, metrics) = (theme.palette, theme.metrics);
        let (current, set) = value(&self.id, self.value, || self.default_value, window, cx);
        let current: Rc<[SharedString]> = current.into();
        let rows: Rc<[Row]> = self
            .items
            .iter()
            .map(|item| Row {
                id: item.id.clone(),
                label: item.label.clone(),
                selectable: !item.disabled,
            })
            .collect();
        let state =
            window.use_keyed_state((self.id.clone(), "listbox"), cx, |_, cx| ListboxState {
                memory: RowsMemory::default(),
                focus: cx.focus_handle(),
            });
        let focus = state.read(cx).focus.clone();
        let active = state.read(cx).memory.current(&rows, &current);
        let ring = focus_visible(&focus, window);
        let focused = focus.is_focused(window);
        let count = rows.len();
        let menu = self
            .menu
            .as_ref()
            .map(|_| RowMenu::new(&self.id, window, cx));
        let multiple = self.multiple;
        let clicks = if self.open_on_click { 1 } else { 2 };

        let change = {
            let on_value_change = self.on_value_change;
            Rc::new(
                move |value: Option<Vec<SharedString>>, window: &mut Window, cx: &mut App| {
                    let Some(value) = value else { return };
                    set(value.clone(), cx);
                    if let Some(on_value_change) = &on_value_change {
                        on_value_change(&value, window, cx);
                    }
                },
            )
        };
        let options: Vec<AnyElement> = self
            .items
            .into_iter()
            .enumerate()
            .map(|(index, item)| {
                let selected = current.contains(&item.id);
                let active = active == Some(index);
                let (rows, current) = (rows.clone(), current.clone());
                let (state, change, on_open) =
                    (state.clone(), change.clone(), self.on_open.clone());
                let two_lines = item.meta.is_some();
                let disabled = item.disabled;
                let text = color(if selected {
                    palette.accent
                } else if item.muted {
                    palette.text_subtle
                } else {
                    palette.text
                });
                let hover = color(palette.text_muted);
                let muted = item.muted && !selected;
                let about = [
                    item.description.as_ref().map(|text| text.label.clone()),
                    item.meta_icon.as_ref().map(|(_, label)| label.clone()),
                    item.meta.clone(),
                    item.trailing_label.clone(),
                ]
                .into_iter()
                .flatten()
                .filter(|text| !text.is_empty())
                .map(|text| text.to_string())
                .collect::<Vec<_>>()
                .join(", ");
                let label = div()
                    .min_w_0()
                    .when(two_lines, |this| {
                        this.flex_1()
                            .truncate()
                            .font_weight(FontWeight(FONT_WEIGHT_SEMIBOLD))
                    })
                    .child(item.label.clone());
                let description = item.description.map(|description| {
                    div()
                        .min_w_0()
                        .when(two_lines, |this| this.flex_1().truncate())
                        .text_size(length(metrics.font_sm.large))
                        .font_weight(FontWeight::NORMAL)
                        .text_color(color(palette.text_muted))
                        .map(|this| match description.element {
                            Some(element) => this.child(element),
                            None => this.child(description.label),
                        })
                });
                let meta_icon = item
                    .meta_icon
                    .map(|(icon, _)| icon.size(metrics.icon_3).into_any_element());
                let trailing = item.trailing.map(|trailing| {
                    div()
                        .flex_none()
                        .font_features(tabular_numbers())
                        .text_size(length(metrics.font_sm.large))
                        .font_weight(FontWeight::NORMAL)
                        .child(trailing)
                });
                let content = div().flex().flex_col().flex_1().min_w_0();
                let row = div()
                    .flex()
                    .items_center()
                    .w_full()
                    .gap(length(if two_lines {
                        metrics.space_3
                    } else {
                        metrics.space_2
                    }))
                    .when(disabled, |this| this.opacity(0.55))
                    .children(item.leading.map(|leading| div().flex_none().child(leading)));
                let line = || div().flex().items_center().gap(length(metrics.space_2));
                let row = match item.meta {
                    Some(meta) => row.child(
                        content
                            .gap(length(metrics.space_0_5))
                            .child(
                                line().child(label).child(
                                    div()
                                        .flex()
                                        .flex_none()
                                        .items_center()
                                        .gap(length(metrics.space_1))
                                        .text_size(length(metrics.font_xs.large))
                                        .when(!selected, |this| {
                                            this.text_color(color(palette.text_muted))
                                        })
                                        .children(meta_icon)
                                        .child(meta),
                                ),
                            )
                            .child(line().children(description).children(trailing)),
                    ),
                    None => row
                        .child(content.child(label).children(description))
                        .children(trailing),
                };
                div()
                    .id(option_id(&self.id, &item.id))
                    .test_support()
                    .role(Role::ListBoxOption)
                    .aria_label(item.label)
                    .aria_selected(selected)
                    .aria_position_in_set(index)
                    .aria_size_of_set(count)
                    .when(!about.is_empty(), |this| this.aria_description(about))
                    .when(active && focused, |this| this.aria_active_descendant())
                    .flex()
                    .items_center()
                    .min_h(length(metrics.row_height_md))
                    // The focus ring is inside, because the list can scroll.
                    .px(length(metrics.space_3 - 2.))
                    .py(length(
                        if two_lines {
                            metrics.space_2
                        } else {
                            metrics.control_padding_block_sm
                        } - 2.,
                    ))
                    .border_2()
                    .border_color(if ring && active {
                        color(palette.focus)
                    } else {
                        transparent_black()
                    })
                    .rounded(length(metrics.radius_sm))
                    .text_color(text)
                    .when(selected, |this| {
                        this.bg(color(palette.accent_soft))
                            .font_weight(FontWeight(FONT_WEIGHT_SEMIBOLD))
                    })
                    .when(!selected, |this| {
                        this.hover(|style| {
                            let style = style.bg(color(palette.surface_muted));
                            if muted {
                                style.text_color(hover)
                            } else {
                                style
                            }
                        })
                    })
                    .cursor(if disabled {
                        CursorStyle::OperationNotAllowed
                    } else {
                        CursorStyle::PointingHand
                    })
                    .on_click(move |event, window, cx| {
                        let modifiers = event.modifiers();
                        let how = Selecting {
                            toggle: modifiers.secondary(cx),
                            extend: modifiers.shift,
                        };
                        let value = state.update(cx, |state, cx| {
                            state.focus.focus(window, cx);
                            state.memory.focused = Some(rows[index].id.clone());
                            cx.notify();
                            state.memory.select(&rows, &current, index, multiple, how)
                        });
                        change(value, window, cx);
                        if let Some(on_open) = on_open.as_ref().filter(|_| !disabled)
                            && event.click_count() == clicks
                        {
                            on_open(&rows[index].id, window, cx);
                        }
                    })
                    .child(row)
                    .when_some(menu.as_ref(), |this, menu| menu.attach(this, &item.id))
                    .a11y_disabled(disabled)
                    .into_any_element()
            })
            .collect();
        let names = rows.clone();
        let menu_layer = menu
            .as_ref()
            .zip(self.menu.as_ref())
            .map(|(menu, entries)| {
                let find = move |value: &SharedString| {
                    let row = names.iter().find(|row| row.id == *value)?;
                    Some((row.id.clone(), row.label.clone()))
                };
                menu.render(find, entries, self.on_menu_select, cx)
            });
        let list = div()
            .id(self.id)
            .role(Role::ListBox)
            .aria_label(self.label)
            .track_focus(&focus.tab_stop(true))
            .w_full()
            .min_w_0()
            .min_h(px(0.))
            .line_height(relative(metrics.line_height_normal))
            .on_key_down(move |event: &KeyDownEvent, window, cx| {
                let key = &event.keystroke;
                if let (Some(menu), Some(active)) = (&menu, active)
                    && is_menu_key(event)
                {
                    cx.stop_propagation();
                    menu.open_at_row(&rows[active].id, cx);
                    return;
                }
                if key.key == "enter" && !key.modifiers.modified() {
                    if let (Some(on_open), Some(active)) = (&self.on_open, active)
                        && rows[active].selectable
                    {
                        cx.stop_propagation();
                        on_open(&rows[active].id, window, cx);
                    }
                    return;
                }
                let (used, value) = state.update(cx, |state, cx| {
                    cx.notify();
                    state
                        .memory
                        .key(&rows, &current, key, multiple, self.typeahead)
                });
                if used {
                    cx.stop_propagation();
                    change(value, window, cx);
                }
            })
            .children(options);
        // The menu is not a part of the list, so that its keys do not move the selection.
        match menu_layer {
            Some(menu) => div()
                .w_full()
                .min_w_0()
                .child(list)
                .child(menu)
                .into_any_element(),
            None => list.into_any_element(),
        }
    }
}
