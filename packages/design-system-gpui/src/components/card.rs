use gpui::{
    AnyElement, App, ClickEvent, CursorStyle, Div, ElementId, InteractiveElement as _, IntoElement,
    ParentElement, RenderOnce, Role, SharedString, StatefulInteractiveElement as _, Styled as _,
    Window, div, prelude::FluentBuilder as _, px, transparent_black,
};
use gpui_kit::base;

use crate::{
    focus_ring::{focus_ring, focus_visible},
    theme::{Theme, color, length, shadow},
    tokens::{SHADOW_MD_DARK, SHADOW_MD_LIGHT, SHADOW_XS_DARK, SHADOW_XS_LIGHT},
};

/// The border and the shadow of a [`Card`].
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub enum CardVariant {
    #[default]
    Default,
    Elevated,
    Outlined,
}

/// The space inside a [`Card`].
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub enum CardPadding {
    None,
    Sm,
    #[default]
    Md,
    Lg,
}

type ClickHandler = Box<dyn Fn(&ClickEvent, &mut Window, &mut App)>;

struct Click {
    label: SharedString,
    href: Option<SharedString>,
    handler: Option<ClickHandler>,
}

/// A box around content that belongs together.
#[derive(IntoElement)]
pub struct Card {
    id: ElementId,
    variant: CardVariant,
    padding: CardPadding,
    label: Option<SharedString>,
    click: Option<Click>,
    header: Option<AnyElement>,
    footer: Option<AnyElement>,
    children: Vec<AnyElement>,
}

impl Card {
    #[track_caller]
    pub fn new() -> Self {
        Self {
            id: ElementId::CodeLocation(*std::panic::Location::caller()),
            variant: CardVariant::default(),
            padding: CardPadding::default(),
            label: None,
            click: None,
            header: None,
            footer: None,
            children: Vec::new(),
        }
    }

    /// The default is the place in the source code. Set it for cards that you make in a loop.
    pub fn id(mut self, id: impl Into<ElementId>) -> Self {
        self.id = id.into();
        self
    }

    pub fn variant(mut self, variant: CardVariant) -> Self {
        self.variant = variant;
        self
    }

    pub fn padding(mut self, padding: CardPadding) -> Self {
        self.padding = padding;
        self
    }

    /// Makes the card an article with this name for screen readers.
    pub fn article(mut self, label: impl Into<SharedString>) -> Self {
        self.label = Some(label.into());
        self
    }

    /// Makes the card a link to this address. The label is its name for screen readers.
    pub fn href(mut self, label: impl Into<SharedString>, href: impl Into<SharedString>) -> Self {
        self.click = Some(Click {
            label: label.into(),
            href: Some(href.into()),
            handler: None,
        });
        self
    }

    /// Makes the card a link in the application. The label is its name for screen readers.
    pub fn on_click(
        mut self,
        label: impl Into<SharedString>,
        handler: impl Fn(&ClickEvent, &mut Window, &mut App) + 'static,
    ) -> Self {
        self.click = Some(Click {
            label: label.into(),
            href: None,
            handler: Some(Box::new(handler)),
        });
        self
    }

    pub fn header(mut self, header: impl IntoElement) -> Self {
        self.header = Some(header.into_any_element());
        self
    }

    /// Usually a button.
    pub fn footer(mut self, footer: impl IntoElement) -> Self {
        self.footer = Some(footer.into_any_element());
        self
    }
}

impl Default for Card {
    #[track_caller]
    fn default() -> Self {
        Self::new()
    }
}

impl ParentElement for Card {
    fn extend(&mut self, elements: impl IntoIterator<Item = AnyElement>) {
        self.children.extend(elements);
    }
}

impl RenderOnce for Card {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let theme = Theme::current(window, cx);
        let (palette, metrics) = (theme.palette, theme.metrics);
        let shadows = |light, dark| shadow(if theme.dark { dark } else { light });
        let raised = shadows(SHADOW_MD_LIGHT, SHADOW_MD_DARK);
        let (border, background, shadow) = match self.variant {
            CardVariant::Default => (
                color(palette.border),
                color(palette.surface_raised),
                shadows(SHADOW_XS_LIGHT, SHADOW_XS_DARK),
            ),
            CardVariant::Elevated => (
                transparent_black(),
                color(palette.surface_raised),
                raised.clone(),
            ),
            CardVariant::Outlined => (
                color(palette.border_strong),
                transparent_black(),
                Vec::new(),
            ),
        };
        let radius = length(metrics.radius_xl);
        let padding = length(match self.padding {
            CardPadding::None => 0.,
            CardPadding::Sm => metrics.space_3,
            CardPadding::Md => metrics.space_5,
            CardPadding::Lg => metrics.space_8,
        });
        let style = |this: Div| {
            this.w_full()
                .min_w_0()
                .overflow_hidden()
                .border_1()
                .border_color(border)
                .rounded(radius)
                .bg(background)
                .shadow(shadow)
        };
        let content = if self.header.is_some() || self.footer.is_some() {
            let part = |first: bool, content: AnyElement| {
                div()
                    .p(padding)
                    .when(!first, |this| this.pt_0())
                    .child(content)
            };
            let header = self.header.map(|header| part(true, header));
            let first = header.is_none();
            div()
                .children(header)
                .child(
                    div()
                        .p(padding)
                        .when(!first, |this| this.pt_0())
                        .children(self.children),
                )
                .children(self.footer.map(|footer| part(false, footer).flex()))
        } else {
            div().p(padding).children(self.children)
        };
        let Some(click) = self.click else {
            return style(div())
                .id(self.id)
                .when_some(self.label, |this, label| {
                    this.role(Role::Article).aria_label(label)
                })
                .child(content)
                .into_any_element();
        };
        let focus = window
            .use_keyed_state((self.id.clone(), "focus"), cx, |_, cx| cx.focus_handle())
            .read(cx)
            .clone();
        let hovered = window.use_keyed_state((self.id.clone(), "hovered"), cx, |_, _| false);
        let lifted = *hovered.read(cx);
        let link = base::Button::new(self.id)
            .role(Role::Link)
            .accessibility_label(click.label)
            .track_focus(&focus)
            .w_full()
            .rounded(radius)
            .cursor(CursorStyle::PointingHand)
            .line_height(window.text_style().line_height)
            .on_hover(move |over, _, cx| {
                hovered.update(cx, |hovered, cx| {
                    *hovered = *over;
                    cx.notify();
                });
            })
            .on_click(move |event, window, cx| {
                if let Some(handler) = &click.handler {
                    handler(event, window, cx);
                }
                if let Some(href) = &click.href {
                    cx.open_url(href);
                }
            })
            .child(
                style(div())
                    .when(lifted, |this| this.relative().top(px(-2.)).shadow(raised))
                    .child(content),
            );
        focus_ring(link, focus_visible(&focus, window), radius, &theme).into_any_element()
    }
}
