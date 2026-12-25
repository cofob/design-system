use gpui::{
    AnyElement, App, CursorStyle, ElementId, FontWeight, InteractiveElement as _, IntoElement,
    ParentElement, RenderOnce, Role, SharedString, StatefulInteractiveElement as _, Styled as _,
    Window, div, prelude::FluentBuilder as _, px,
};
use gpui_kit::base;

use crate::{
    Icon,
    components::{
        text_flow::{TextPart, line},
        tone::Tone,
    },
    focus_ring::{focus_ring, focus_visible},
    icons,
    theme::{Theme, color, length},
    tokens::FONT_WEIGHT_SEMIBOLD,
};

/// The place of an [`Alert`].
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub enum AlertVariant {
    #[default]
    Default,
    /// At the top of a window, from edge to edge.
    Banner,
}

type DismissHandler = Box<dyn Fn(&mut Window, &mut App)>;

/// A message about the page or about an action.
#[derive(IntoElement)]
pub struct Alert {
    id: ElementId,
    tone: Tone,
    variant: AlertVariant,
    title: Option<SharedString>,
    text: Option<TextPart>,
    icon: Option<Icon>,
    dismiss_label: SharedString,
    on_dismiss: Option<DismissHandler>,
    children: Vec<AnyElement>,
}

impl Alert {
    pub fn new(id: impl Into<ElementId>) -> Self {
        Self {
            id: id.into(),
            tone: Tone::Info,
            variant: AlertVariant::default(),
            title: None,
            text: None,
            icon: None,
            dismiss_label: "Dismiss".into(),
            on_dismiss: None,
            children: Vec::new(),
        }
    }

    /// The default is [`Tone::Info`].
    pub fn tone(mut self, tone: Tone) -> Self {
        self.tone = tone;
        self
    }

    pub fn variant(mut self, variant: AlertVariant) -> Self {
        self.variant = variant;
        self
    }

    pub fn title(mut self, title: impl Into<SharedString>) -> Self {
        self.title = Some(title.into());
        self
    }

    /// The message. Children come below it, for example a button.
    pub fn text(mut self, text: impl Into<TextPart>) -> Self {
        self.text = Some(text.into());
        self
    }

    pub fn icon(mut self, icon: Icon) -> Self {
        self.icon = Some(icon);
        self
    }

    /// The name of the button that closes the alert. The default is "Dismiss".
    pub fn dismiss_label(mut self, label: impl Into<SharedString>) -> Self {
        self.dismiss_label = label.into();
        self
    }

    /// Shows a button that closes the alert.
    pub fn on_dismiss(mut self, handler: impl Fn(&mut Window, &mut App) + 'static) -> Self {
        self.on_dismiss = Some(Box::new(handler));
        self
    }
}

impl ParentElement for Alert {
    fn extend(&mut self, elements: impl IntoIterator<Item = AnyElement>) {
        self.children.extend(elements);
    }
}

impl RenderOnce for Alert {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let theme = Theme::current(window, cx);
        let (palette, metrics) = (theme.palette, theme.metrics);
        let colors = self.tone.colors(palette);
        let text = match self.tone {
            Tone::Neutral => color(palette.text),
            _ => colors.text,
        };
        let banner = self.variant == AlertVariant::Banner;
        let gap = length(metrics.space_1);
        let focus = window
            .use_keyed_state((self.id.clone(), "focus"), cx, |_, cx| cx.focus_handle())
            .read(cx)
            .clone();
        let dismiss = self.on_dismiss.map(|on_dismiss| {
            let button = base::Button::new("dismiss")
                .track_focus(&focus)
                .accessibility_label(self.dismiss_label)
                .size(length(metrics.control_height_sm))
                .rounded(length(metrics.radius_md))
                .cursor(CursorStyle::PointingHand)
                .hover(|style| style.bg(text.opacity(0.1)))
                .on_click(move |_, window, cx| on_dismiss(window, cx))
                .child(Icon::new(icons::CROSS).size(metrics.icon_3));
            div()
                .flex_none()
                .m(length((metrics.icon_6 - metrics.control_height_sm) / 2.))
                .child(focus_ring(
                    button,
                    focus_visible(&focus, window),
                    length(metrics.radius_md),
                    &theme,
                ))
        });
        let titled = self.title.is_some();
        div()
            .id(self.id)
            .role(if self.tone == Tone::Danger {
                Role::Alert
            } else {
                Role::Status
            })
            .flex()
            .w_full()
            .items_start()
            .gap(length(metrics.space_3))
            .px(length(metrics.space_4))
            .py(length(metrics.space_3))
            .border_1()
            .border_color(colors.border)
            .bg(colors.surface)
            .text_color(text)
            .map(|this| {
                if banner {
                    this.border_l_0().border_r_0()
                } else {
                    this.rounded(length(metrics.radius_lg))
                }
            })
            .when_some(self.icon, |this, icon| {
                let style = window.text_style();
                let line = style
                    .line_height
                    .to_pixels(style.font_size, window.rem_size());
                let height = length(metrics.icon_4_5).to_pixels(window.rem_size());
                let top = ((line - height) / 2.).min(px(metrics.target_size));
                this.child(div().flex_none().mt(top).child(icon.size(metrics.icon_4_5)))
            })
            .child(
                div()
                    .flex()
                    .flex_col()
                    .flex_1()
                    .min_w_0()
                    .gap(gap)
                    .when_some(self.title, |this, title| {
                        this.child(line(
                            "title",
                            div().font_weight(FontWeight(FONT_WEIGHT_SEMIBOLD)),
                            title.into(),
                        ))
                    })
                    // The web puts the space of the text also below a missing title.
                    .when(!titled, |this| this.pt(gap))
                    .when_some(self.text, |this, text| {
                        this.child(line("text", div(), text))
                    })
                    .when(!self.children.is_empty(), |this| {
                        this.child(
                            div()
                                .flex()
                                .flex_col()
                                .items_start()
                                .pt(gap)
                                .children(self.children),
                        )
                    }),
            )
            .children(dismiss)
    }
}
