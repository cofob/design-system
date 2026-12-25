use gpui::{
    AnyElement, App, ClickEvent, CursorStyle, ElementId, IntoElement, ParentElement as _, Pixels,
    RenderOnce, Role, SharedString, StatefulInteractiveElement as _, Styled as _, UnderlineStyle,
    Window, div, prelude::FluentBuilder as _,
};
use gpui_kit::base;

use crate::{
    components::{
        selectable::run_text,
        text_flow::{TextPart, on_baseline},
    },
    focus_ring::{focus_ring, focus_visible},
    scope,
    theme::{Theme, color, length},
};

/// When a [`Link`] has an underline.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum LinkUnderline {
    Always,
    Hover,
    None,
}

type ClickHandler = Box<dyn Fn(&ClickEvent, &mut Window, &mut App)>;

/// A link in a text or in a list.
#[derive(IntoElement)]
pub struct Link {
    id: ElementId,
    label: SharedString,
    trailing: Option<AnyElement>,
    accessibility_label: Option<SharedString>,
    href: Option<SharedString>,
    external: bool,
    quiet: bool,
    underline: Option<LinkUnderline>,
    on_click: Option<ClickHandler>,
}

impl Link {
    pub fn new(id: impl Into<ElementId>, label: impl Into<SharedString>) -> Self {
        Self {
            id: id.into(),
            label: label.into(),
            trailing: None,
            accessibility_label: None,
            href: None,
            external: false,
            quiet: false,
            underline: None,
            on_click: None,
        }
    }

    /// A small element after the label, such as an [`crate::InlineEmoji`].
    pub fn trailing(mut self, trailing: impl IntoElement) -> Self {
        self.trailing = Some(trailing.into_any_element());
        self
    }

    /// The name for screen readers. The default is the label.
    pub fn accessibility_label(mut self, label: impl Into<SharedString>) -> Self {
        self.accessibility_label = Some(label.into());
        self
    }

    /// The system opens this address, usually in the browser. For a page of the application, use
    /// [`Link::on_click`].
    pub fn href(mut self, href: impl Into<SharedString>) -> Self {
        self.href = Some(href.into());
        self
    }

    /// Tells screen readers that the link leaves the application.
    pub fn external(mut self, external: bool) -> Self {
        self.external = external;
        self
    }

    /// Has the color of the text around it.
    pub fn quiet(mut self, quiet: bool) -> Self {
        self.quiet = quiet;
        self
    }

    pub fn underline(mut self, underline: LinkUnderline) -> Self {
        self.underline = Some(underline);
        self
    }

    pub fn on_click(
        mut self,
        handler: impl Fn(&ClickEvent, &mut Window, &mut App) + 'static,
    ) -> Self {
        self.on_click = Some(Box::new(handler));
        self
    }
}

impl From<Link> for TextPart {
    fn from(link: Link) -> Self {
        Self::element(link.label.clone(), link)
    }
}

impl RenderOnce for Link {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let theme = Theme::current(window, cx);
        let palette = theme.palette;
        let state = window.use_keyed_state((self.id.clone(), "state"), cx, |_, cx| {
            (cx.focus_handle(), false)
        });
        let (focus, hovered) = state.read(cx).clone();
        let ring = focus_visible(&focus, window);
        let active = hovered || ring;
        let text = match (self.quiet, active) {
            (true, _) => window.text_style().color,
            (false, true) => color(palette.accent_hover),
            (false, false) => color(palette.accent),
        };
        let prose = scope::values().prose.then_some(LinkUnderline::Always);
        let line = match (self.underline.or(prose), self.quiet) {
            (Some(LinkUnderline::Always), _) => Some(text),
            (Some(LinkUnderline::None), _) => None,
            (Some(LinkUnderline::Hover), _) | (None, false) => active.then_some(text),
            (None, true) => Some(if active { text } else { text.opacity(0.45) }),
        };
        let name = self
            .accessibility_label
            .unwrap_or_else(|| self.label.clone());
        let name = if self.external {
            format!("{name} (opens in the browser)").into()
        } else {
            name
        };
        let href = self.href;
        let on_click = self.on_click;
        let font_size = window.text_style().font_size.to_pixels(window.rem_size());
        let mut label = div().min_w_0();
        let style = window.text_style();
        if style.text_overflow.is_some() {
            // gpui cuts a text by the sum of its characters. With kerning, a text is narrower than that and loses its
            // end although there is space.
            let text = cx.text_system();
            let font = text.resolve_font(&style.font());
            let width: Pixels = self
                .label
                .chars()
                .map(|char| text.layout_width(font, font_size, char))
                .sum();
            label = label.w(width.ceil()).max_w_full();
        }
        let mut label = label.child(run_text(self.label));
        label.text_style().underline = line.map(|color| UnderlineStyle {
            thickness: font_size * 0.12,
            color: Some(color),
            wavy: false,
        });
        let link = base::Button::new(self.id)
            .role(Role::Link)
            .accessibility_label(name)
            .track_focus(&focus)
            .line_height(window.text_style().line_height)
            .min_w_0()
            .max_w_full()
            .justify_start()
            .cursor(CursorStyle::PointingHand)
            .text_color(text)
            .on_hover(move |hovered, _, cx| {
                state.update(cx, |state, cx| {
                    state.1 = *hovered;
                    cx.notify();
                });
            })
            .on_click(move |event, window, cx| {
                if let Some(on_click) = &on_click {
                    on_click(event, window, cx);
                }
                if let Some(href) = &href {
                    cx.open_url(href);
                }
            })
            .child(label)
            .when_some(self.trailing, |this, trailing| {
                let place = on_baseline(trailing);
                this.items_end()
                    .child(div().ml(font_size * 0.25).child(place))
            });
        focus_ring(link, ring, length(theme.metrics.radius_xs), &theme)
    }
}
