use std::rc::Rc;

use gpui::{
    AnyElement, App, Bounds, ClickEvent, CursorStyle, ElementId, Entity, FontWeight, Hsla,
    InteractiveElement as _, IntoElement, KeyDownEvent, ParentElement as _, RenderOnce, Role,
    SharedString, StatefulInteractiveElement as _, Styled, UnderlineStyle, Window,
    accesskit::AriaCurrent, div, prelude::FluentBuilder as _,
};
use gpui_kit::base::{self, ElementExt as _, actions::Cancel};

use crate::{
    Icon,
    components::{
        floating::{Place, floating, panel},
        link_item::{Follow, LinkItem},
        modal::{PANEL_CONTEXT, keyed_focus},
        open_state::{OpenProps, OpenState, open_props},
        popover::appear,
        tooltip::Side,
    },
    focus_ring::{focus_ring, focus_visible},
    icons, scope,
    theme::{Theme, color, length},
    tokens::{CONTENT_DEFAULT, FONT_WEIGHT_SEMIBOLD},
};

/// The window width below which the links of a [`Navbar`] are in a menu.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub enum NavbarCollapse {
    #[default]
    Mobile,
    Tablet,
    Never,
}

/// The look of the menu of a [`Navbar`].
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub enum NavbarMenu {
    #[default]
    Floating,
    /// As wide as the bar.
    Flush,
}

/// The background of a [`Navbar`].
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub enum NavbarSurface {
    #[default]
    Solid,
    Translucent,
}

/// The bar at the top of an application, with a name, links, and actions.
#[derive(IntoElement)]
pub struct Navbar {
    id: ElementId,
    brand: AnyElement,
    brand_label: Option<SharedString>,
    on_home: Option<Follow>,
    links: Vec<LinkItem>,
    actions: Option<AnyElement>,
    menu_label: SharedString,
    menu_toggle_label: SharedString,
    collapse_at: NavbarCollapse,
    menu_variant: NavbarMenu,
    surface: NavbarSurface,
    sticky: bool,
    opening: OpenProps,
}

open_props!(Navbar);

impl Navbar {
    pub fn new(id: impl Into<ElementId>, brand: impl IntoElement) -> Self {
        Self {
            id: id.into(),
            brand: brand.into_any_element(),
            brand_label: None,
            on_home: None,
            links: Vec::new(),
            actions: None,
            menu_label: "Main navigation".into(),
            menu_toggle_label: "Menu".into(),
            collapse_at: NavbarCollapse::default(),
            menu_variant: NavbarMenu::default(),
            surface: NavbarSurface::default(),
            sticky: false,
            opening: OpenProps::default(),
        }
    }

    /// Makes the brand a link with this name.
    pub fn on_home(
        mut self,
        label: impl Into<SharedString>,
        handler: impl Fn(&ClickEvent, &mut Window, &mut App) + 'static,
    ) -> Self {
        self.brand_label = Some(label.into());
        self.on_home = Some(Rc::new(handler));
        self
    }

    pub fn links(mut self, links: impl IntoIterator<Item = LinkItem>) -> Self {
        self.links.extend(links);
        self
    }

    /// Elements after the links, for example a [`crate::ThemeToggle`].
    pub fn actions(mut self, actions: impl IntoElement) -> Self {
        self.actions = Some(actions.into_any_element());
        self
    }

    /// The name of the links for screen readers.
    pub fn menu_label(mut self, label: impl Into<SharedString>) -> Self {
        self.menu_label = label.into();
        self
    }

    /// The name of the button that opens the menu.
    pub fn menu_toggle_label(mut self, label: impl Into<SharedString>) -> Self {
        self.menu_toggle_label = label.into();
        self
    }

    pub fn collapse_at(mut self, collapse_at: NavbarCollapse) -> Self {
        self.collapse_at = collapse_at;
        self
    }

    pub fn menu_variant(mut self, variant: NavbarMenu) -> Self {
        self.menu_variant = variant;
        self
    }

    pub fn surface(mut self, surface: NavbarSurface) -> Self {
        self.surface = surface;
        self
    }

    /// The look of a bar that stays at the top: a background and a line. Put it above the scroll area.
    pub fn sticky(mut self, sticky: bool) -> Self {
        self.sticky = sticky;
        self
    }
}

impl RenderOnce for Navbar {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let theme = Theme::current(window, cx);
        let (palette, metrics) = (theme.palette, theme.metrics);
        let rem = window.rem_size();
        let limit = match self.collapse_at {
            NavbarCollapse::Mobile => 768.,
            NavbarCollapse::Tablet => 1025.,
            NavbarCollapse::Never => 0.,
        };
        let beside_sidebar = scope::values().beside_sidebar;
        let small = window.viewport_size().width < length(768.).to_pixels(rem);
        let collapsed = window.viewport_size().width < length(limit).to_pixels(rem);
        let translucent = self.surface == NavbarSurface::Translucent;
        let canvas = color(palette.canvas).opacity(if translucent { 0.92 } else { 1. });

        let state = OpenState::keyed(&self.id, self.opening, window, cx);
        OpenState::close_on_focus_out(&state, window, cx);
        let focus = state.read(cx).focus.clone();
        let links: Vec<AnyElement> = self
            .links
            .into_iter()
            .enumerate()
            .map(|(index, link)| {
                let id = (self.id.clone(), format!("{index}")).into();
                navbar_link(id, link, collapsed.then_some(&state), window, cx)
            })
            .collect();
        let list = div()
            .flex()
            .gap(length(metrics.space_3))
            .map(|this| {
                if collapsed {
                    this.flex_col()
                } else {
                    this.flex_wrap()
                }
            })
            .children(links);
        let end = if collapsed {
            let (open, _) = OpenState::sync(&state, &focus, window, cx);
            let toggle = toggle(&self.id, self.menu_toggle_label, &state, open, window, cx);
            let bar = state.read(cx).trigger;
            let layer = (open && bar != Bounds::default()).then(|| {
                let flush = self.menu_variant == NavbarMenu::Flush;
                let inset = length(metrics.space_4).to_pixels(rem);
                let gap = length(metrics.space_1).to_pixels(rem);
                let mut place = bar;
                if !flush {
                    place.origin.x += inset;
                    place.size.width -= inset * 2.;
                }
                let menu = if flush {
                    div()
                        .border_y_1()
                        .border_color(color(palette.border))
                        .bg(canvas)
                        .px(length(metrics.space_4))
                        .py(length(metrics.space_3))
                } else {
                    let menu = panel(&theme).p(length(metrics.space_4));
                    if translucent { menu.bg(canvas) } else { menu }
                };
                let menu = menu
                    .id((self.id.clone(), "menu"))
                    .role(Role::Navigation)
                    .aria_label(self.menu_label.clone())
                    .key_context(PANEL_CONTEXT)
                    .track_focus(&focus)
                    .tab_stop(false)
                    .flex()
                    .flex_col()
                    .gap(length(metrics.space_4))
                    .w(place.size.width)
                    .on_action({
                        let state = state.clone();
                        move |_: &Cancel, window, cx| OpenState::set(&state, false, window, cx)
                    })
                    .on_key_down({
                        let state = state.clone();
                        move |event: &KeyDownEvent, window, cx| {
                            if event.keystroke.key == "escape" {
                                cx.stop_propagation();
                                OpenState::set(&state, false, window, cx);
                            }
                        }
                    })
                    .on_mouse_down_out({
                        let state = state.clone();
                        move |event, window, cx| {
                            OpenState::press_outside(&state, event.position, window, cx);
                        }
                    })
                    .child(list)
                    .children(self.actions.map(|actions| {
                        div()
                            .flex()
                            .flex_wrap()
                            .items_center()
                            .gap(length(metrics.space_2))
                            .pt(length(metrics.space_3))
                            .border_t_1()
                            .border_color(color(palette.border))
                            .child(actions)
                    }));
                let menu = appear((self.id.clone(), "enter").into(), menu, metrics.space_1, cx);
                floating(
                    Place::Side(place, Side::Bottom, if flush { gap * 0. } else { gap }),
                    menu,
                )
            });
            div()
                .flex_none()
                .child(
                    div()
                        .capture_any_mouse_down(OpenState::remember_press(&state))
                        .child(toggle),
                )
                .children(layer)
        } else {
            div()
                .flex()
                .items_center()
                .min_w_0()
                .gap(length(metrics.space_4))
                .child(
                    div()
                        .id((self.id.clone(), "links"))
                        .role(Role::Navigation)
                        .aria_label(self.menu_label)
                        .child(list),
                )
                .children(self.actions)
        };
        let brand = brand(
            &self.id,
            self.brand,
            self.brand_label,
            self.on_home,
            window,
            cx,
        );
        let padding = length(metrics.space_4);
        let content = div()
            .flex()
            .w_full()
            .min_w_0()
            .items_center()
            .justify_between()
            .gap(padding)
            .when(self.sticky && !beside_sidebar, |this| {
                this.max_w(length(CONTENT_DEFAULT))
            })
            .child(brand)
            .child(end);
        let bar = div()
            .flex()
            .justify_center()
            .w_full()
            .min_w_0()
            .items_center()
            .px(padding)
            .py(length(metrics.space_2))
            .map(|this| {
                if self.sticky {
                    this.when(!(beside_sidebar && small), Styled::border_b_1)
                        .border_color(color(palette.border))
                        .bg(canvas)
                } else if beside_sidebar {
                    this
                } else {
                    this.max_w(length(CONTENT_DEFAULT + 2. * metrics.space_4))
                        .mx_auto()
                }
            })
            .child(content);
        div()
            .id(self.id)
            .w_full()
            .on_prepaint(OpenState::track(&state))
            .child(bar)
    }
}

fn brand(
    id: &ElementId,
    brand: AnyElement,
    label: Option<SharedString>,
    on_home: Option<Follow>,
    window: &mut Window,
    cx: &mut App,
) -> AnyElement {
    let theme = Theme::current(window, cx);
    let look = |text: gpui::Div| {
        text.flex_none()
            .whitespace_nowrap()
            .font_weight(FontWeight(FONT_WEIGHT_SEMIBOLD))
            .text_color(color(theme.palette.text_strong))
    };
    let Some(on_home) = on_home else {
        return look(div()).child(brand).into_any_element();
    };
    let focus = keyed_focus(id, "brand-focus", window, cx);
    let link = base::Button::new((id.clone(), "brand"))
        .role(Role::Link)
        .track_focus(&focus)
        .accessibility_label(label.unwrap_or_default())
        .cursor(CursorStyle::PointingHand)
        .on_click(move |event, window, cx| on_home(event, window, cx))
        .child(look(div()).child(brand));
    focus_ring(
        link,
        focus_visible(&focus, window),
        length(theme.metrics.radius_xs),
        &theme,
    )
    .into_any_element()
}

fn toggle(
    id: &ElementId,
    label: SharedString,
    state: &Entity<OpenState>,
    open: bool,
    window: &mut Window,
    cx: &mut App,
) -> AnyElement {
    let theme = Theme::current(window, cx);
    let (palette, metrics) = (theme.palette, theme.metrics);
    let focus = keyed_focus(id, "toggle-focus", window, cx);
    let press = OpenState::toggle(state);
    let button = base::Button::new((id.clone(), "toggle"))
        .track_focus(&focus)
        .accessibility_label(label)
        .aria_expanded(open)
        .flex()
        .items_center()
        .justify_center()
        .size(length(metrics.control_height_md))
        .border_1()
        .border_color(color(palette.border))
        .rounded(length(metrics.radius_md))
        .bg(color(palette.surface_raised))
        .text_color(color(palette.text))
        .cursor(CursorStyle::PointingHand)
        .on_click(move |_, window, cx| press(window, cx))
        .child(if open {
            Icon::new(icons::CROSS).size(10.)
        } else {
            Icon::new(icons::MENU).size(16.)
        });
    focus_ring(
        button,
        focus_visible(&focus, window),
        length(metrics.radius_md),
        &theme,
    )
    .into_any_element()
}

fn navbar_link(
    id: ElementId,
    link: LinkItem,
    menu: Option<&Entity<OpenState>>,
    window: &mut Window,
    cx: &mut App,
) -> AnyElement {
    let theme = Theme::current(window, cx);
    let (palette, metrics) = (theme.palette, theme.metrics);
    let focus = keyed_focus(&id, "focus", window, cx);
    let follow = link.follow();
    let in_menu = menu.is_some();
    let menu = menu.cloned();
    let current = link.current;
    let font = length(metrics.font_md.large).to_pixels(window.rem_size());
    let (thickness, line): (f32, Hsla) = if current {
        (0.18, color(palette.marker))
    } else {
        (0.06, color(palette.text))
    };
    let mut label = div().child(link.label.clone());
    label.text_style().underline = Some(UnderlineStyle {
        thickness: font * thickness,
        color: Some(line),
        wavy: false,
    });
    let muted = color(palette.surface_muted);
    let radius = if in_menu {
        metrics.radius_md
    } else {
        metrics.radius_xs
    };
    let link = base::Button::new(id)
        .role(Role::Link)
        .track_focus(&focus)
        .accessibility_label(link.label)
        .justify_start()
        .cursor(CursorStyle::PointingHand)
        .text_color(color(palette.text))
        .rounded(length(radius))
        .when(current, |this| {
            this.a11y_synthetic_children(|node| {
                node.parent_node().set_aria_current(AriaCurrent::Page);
            })
        })
        .when(in_menu, |this| {
            this.w_full()
                .p(length(metrics.space_3))
                .when(current, |this| this.bg(muted))
                .hover(move |style| style.bg(muted))
        })
        .on_click(move |event, window, cx| {
            if let Some(menu) = &menu {
                OpenState::set(menu, false, window, cx);
            }
            follow(event, window, cx);
        })
        .child(label);
    focus_ring(link, focus_visible(&focus, window), length(radius), &theme).into_any_element()
}
