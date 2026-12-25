use std::rc::Rc;

use gpui::{
    AnyElement, App, CursorStyle, ElementId, FontWeight, InteractiveElement as _, IntoElement,
    ParentElement as _, RenderOnce, Role, SharedString, StatefulInteractiveElement as _,
    Styled as _, Toggled, Window, div, relative, rems,
};
use gpui_kit::base;

use crate::{
    components::tooltip::{Side, TooltipText, tooltip},
    focus_ring::{focus_ring, focus_visible},
    theme::{Theme, color, length, tabular_numbers},
    tokens::{FONT_WEIGHT_NORMAL, FONT_WEIGHT_SEMIBOLD},
};

/// An emoji in [`Reactions`] and the people who chose it.
pub struct Reaction {
    id: SharedString,
    label: SharedString,
    icon: AnyElement,
    count: usize,
    selected: bool,
    title: Option<SharedString>,
}

impl Reaction {
    /// The label names the reaction for screen readers. The icon is a text such as "👍" or a picture that fills its
    /// place.
    pub fn new(
        id: impl Into<SharedString>,
        label: impl Into<SharedString>,
        icon: impl IntoElement,
        count: usize,
    ) -> Self {
        Self {
            id: id.into(),
            label: label.into(),
            icon: icon.into_any_element(),
            count,
            selected: false,
            title: None,
        }
    }

    /// The person chose it.
    pub fn selected(mut self, selected: bool) -> Self {
        self.selected = selected;
        self
    }

    /// The text of the tooltip, for example the names of the people.
    pub fn title(mut self, title: impl Into<SharedString>) -> Self {
        self.title = Some(title.into());
        self
    }
}

type ToggleHandler = Rc<dyn Fn(&SharedString, &mut Window, &mut App)>;

/// Emoji with the number of people who chose them.
#[derive(IntoElement)]
pub struct Reactions {
    id: ElementId,
    items: Vec<Reaction>,
    label: SharedString,
    on_toggle: Option<ToggleHandler>,
    children: Vec<AnyElement>,
}

impl Reactions {
    pub fn new(id: impl Into<ElementId>, items: impl IntoIterator<Item = Reaction>) -> Self {
        Self {
            id: id.into(),
            items: items.into_iter().collect(),
            label: "Reactions".into(),
            on_toggle: None,
            children: Vec::new(),
        }
    }

    /// The name of the list for screen readers.
    pub fn label(mut self, label: impl Into<SharedString>) -> Self {
        self.label = label.into();
        self
    }

    /// Gets the identifier when the person adds or removes a reaction. Without it, the reactions are text.
    pub fn on_toggle(
        mut self,
        handler: impl Fn(&SharedString, &mut Window, &mut App) + 'static,
    ) -> Self {
        self.on_toggle = Some(Rc::new(handler));
        self
    }
}

/// Elements after the reactions, for example a button that opens an [`crate::EmojiPicker`].
impl gpui::ParentElement for Reactions {
    fn extend(&mut self, elements: impl IntoIterator<Item = AnyElement>) {
        self.children.extend(elements);
    }
}

impl RenderOnce for Reactions {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let theme = Theme::current(window, cx);
        let gap = length(theme.metrics.space_1);
        let mut items = Vec::new();
        for item in self.items {
            let id = ElementId::from((self.id.clone(), item.id.clone()));
            items.push(reaction(id, item, self.on_toggle.clone(), window, cx));
        }
        div()
            .id(self.id)
            .role(Role::List)
            .aria_label(self.label)
            .flex()
            .flex_wrap()
            .items_center()
            .gap(gap)
            .children(items)
            .children(self.children)
    }
}

fn reaction(
    id: ElementId,
    item: Reaction,
    on_toggle: Option<ToggleHandler>,
    window: &mut Window,
    cx: &mut App,
) -> AnyElement {
    let theme = Theme::current(window, cx);
    let (palette, metrics) = (theme.palette, theme.metrics);
    let font_size = theme.font_size(metrics.font_sm, window);
    let icon_size = theme.font_size(metrics.font_md, window);
    let radius = length(metrics.control_height_xs / 2.);
    let (background, border, text, weight) = if item.selected {
        (
            palette.accent_soft,
            palette.accent,
            palette.accent,
            FONT_WEIGHT_SEMIBOLD,
        )
    } else {
        (
            palette.surface_muted,
            palette.border,
            palette.text,
            FONT_WEIGHT_NORMAL,
        )
    };
    let look = div()
        .flex()
        .min_w(rems(font_size.0 * 2.5))
        .min_h(length(metrics.control_height_xs))
        .items_center()
        .justify_center()
        .gap(length(metrics.space_1))
        .px(length(metrics.space_2))
        .border_1()
        .border_color(color(border))
        .rounded(radius)
        .bg(color(background))
        .text_color(color(text))
        .text_size(font_size)
        .font_weight(FontWeight(weight))
        .line_height(relative(1.))
        .child(
            div()
                .flex()
                .size(rems(icon_size.0 * 1.25))
                .items_center()
                .justify_center()
                .text_size(icon_size)
                .child(item.icon),
        )
        .child(
            div()
                .font_features(tabular_numbers())
                .child(item.count.to_string()),
        );
    let name = SharedString::from(format!("{} {}", item.label, item.count));
    let list_item = |id: &ElementId| {
        div()
            .id((id.clone(), "item"))
            .role(Role::ListItem)
            .aria_label(name.clone())
            .flex()
    };
    let content = match on_toggle {
        None => {
            let content = list_item(&id).child(look).into_any_element();
            (content, false)
        }
        Some(on_toggle) => {
            let focus = window
                .use_keyed_state((id.clone(), "focus"), cx, |_, cx| cx.focus_handle())
                .read(cx)
                .clone();
            let ring = focus_visible(&focus, window);
            let key = item.id;
            let button = base::Button::new(id.clone())
                .accessibility_label(name.clone())
                .aria_toggled(if item.selected {
                    Toggled::True
                } else {
                    Toggled::False
                })
                .track_focus(&focus)
                .rounded(radius)
                .cursor(CursorStyle::PointingHand)
                .line_height(window.text_style().line_height)
                .on_click(move |_, window, cx| on_toggle(&key, window, cx))
                .child(look);
            let button = focus_ring(button, ring, radius, &theme);
            (list_item(&id).child(button).into_any_element(), ring)
        }
    };
    let (content, focused) = content;
    match item.title {
        None => content,
        Some(title) => {
            let text = TooltipText {
                text: title,
                shortcut: None,
                side: Side::Top,
                delay: None,
            };
            tooltip(&id, content, text, focused, window, cx).into_any_element()
        }
    }
}
