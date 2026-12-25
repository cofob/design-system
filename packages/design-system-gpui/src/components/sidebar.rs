use std::{cell::RefCell, rc::Rc};

use gpui::{
    AnyElement, App, CursorStyle, Div, ElementId, FontWeight, InteractiveElement as _, IntoElement,
    ParentElement as _, RenderOnce, Role, ScrollHandle, SharedString,
    StatefulInteractiveElement as _, Styled as _, Window, accesskit::AriaCurrent, canvas, div,
    point, prelude::FluentBuilder as _, px, relative,
};
use gpui_kit::base;

use crate::{
    Badge, Button, Icon,
    components::{
        disclosure::{arrow, open_progress, reveal},
        drawer::Drawer,
        link_item::LinkItem,
        modal::close_dialog,
        open_state::{OpenProps, OpenState},
        scroll_area::{ScrollArea, inner_ring, scroll_focus},
        tooltip::Side,
        trigger::Trigger,
    },
    scope,
    theme::{Size, Theme, color, length},
    tokens::FONT_WEIGHT_SEMIBOLD,
};

/// Links with a title in a [`Sidebar`].
pub struct SidebarGroup {
    links: Vec<LinkItem>,
    label: Option<SharedString>,
    collapsible: bool,
    default_open: bool,
}

impl SidebarGroup {
    pub fn new(links: impl IntoIterator<Item = LinkItem>) -> Self {
        Self {
            links: links.into_iter().collect(),
            label: None,
            collapsible: false,
            default_open: true,
        }
    }

    pub fn label(mut self, label: impl Into<SharedString>) -> Self {
        self.label = Some(label.into());
        self
    }

    /// The person can close the group. It needs a label. The group with the current page is open at first.
    pub fn collapsible(mut self, collapsible: bool) -> Self {
        self.collapsible = collapsible;
        self
    }

    pub fn default_open(mut self, default_open: bool) -> Self {
        self.default_open = default_open;
        self
    }
}

/// The navigation at the side of an application. In a narrow window it is a button that opens a drawer.
#[derive(IntoElement)]
pub struct Sidebar {
    id: ElementId,
    label: SharedString,
    groups: Vec<SidebarGroup>,
    header: Option<AnyElement>,
    footer: Option<AnyElement>,
    trigger: Option<Trigger>,
    trigger_label: SharedString,
    close_label: SharedString,
}

impl Sidebar {
    pub fn new(id: impl Into<ElementId>) -> Self {
        Self {
            id: id.into(),
            label: "Navigation".into(),
            groups: Vec::new(),
            header: None,
            footer: None,
            trigger: None,
            trigger_label: "Menu".into(),
            close_label: "Close menu".into(),
        }
    }

    pub fn group(mut self, group: SidebarGroup) -> Self {
        self.groups.push(group);
        self
    }

    pub fn groups(mut self, groups: impl IntoIterator<Item = SidebarGroup>) -> Self {
        self.groups.extend(groups);
        self
    }

    /// The name for screen readers.
    pub fn label(mut self, label: impl Into<SharedString>) -> Self {
        self.label = label.into();
        self
    }

    pub fn header(mut self, header: impl IntoElement) -> Self {
        self.header = Some(header.into_any_element());
        self
    }

    pub fn footer(mut self, footer: impl IntoElement) -> Self {
        self.footer = Some(footer.into_any_element());
        self
    }

    /// The button in a narrow window, for example an [`crate::IconButton`]. The default is a button with the
    /// [`Sidebar::trigger_label`].
    pub fn trigger(mut self, trigger: impl Into<Trigger>) -> Self {
        self.trigger = Some(trigger.into());
        self
    }

    /// The text of the button in a narrow window.
    pub fn trigger_label(mut self, label: impl Into<SharedString>) -> Self {
        self.trigger_label = label.into();
        self
    }

    /// The button that closes the drawer in a narrow window.
    pub fn close_label(mut self, label: impl Into<SharedString>) -> Self {
        self.close_label = label.into();
        self
    }
}

/// Scrolls the list to the link of the open page when another page opens.
#[derive(Clone, Default)]
struct CurrentLink {
    scroll: ScrollHandle,
    shown: Rc<RefCell<Option<SharedString>>>,
}

impl CurrentLink {
    fn marker(&self, label: SharedString) -> impl IntoElement + use<> {
        let this = self.clone();
        canvas(
            move |link, window, _| {
                let area = this.scroll.bounds();
                let mut shown = this.shown.borrow_mut();
                // Before the first layout, the area has no size.
                if area.size.height <= px(0.) {
                    window.request_animation_frame();
                    return;
                }
                if shown.as_ref() == Some(&label) {
                    return;
                }
                *shown = Some(label);
                if link.top() < area.top() || link.bottom() > area.bottom() {
                    let offset = this.scroll.offset();
                    let y = offset.y + area.center().y - link.center().y;
                    let y = y.clamp(-this.scroll.max_offset().y, px(0.));
                    this.scroll.set_offset(point(offset.x, y));
                    window.request_animation_frame();
                }
            },
            |_, (), _, _| {},
        )
        .absolute()
        .inset_0()
    }
}

impl RenderOnce for Sidebar {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let theme = Theme::current(window, cx);
        let (palette, metrics) = (theme.palette, theme.metrics);
        let narrow = window.viewport_size().width < length(768.).to_pixels(window.rem_size());
        let current = window.use_keyed_state((self.id.clone(), "current"), cx, |_, _| {
            CurrentLink::default()
        });
        let current = current.read(cx).clone();
        let groups: Vec<AnyElement> = self
            .groups
            .into_iter()
            .enumerate()
            .map(|(index, group)| {
                let id = ElementId::from((self.id.clone(), format!("group-{index}")));
                sidebar_group(id, group, (!narrow).then_some(&current), window, cx)
            })
            .collect();
        let nav = div()
            .id((self.id.clone(), "nav"))
            .role(Role::Navigation)
            .aria_label(self.label.clone())
            .flex()
            .flex_col()
            .flex_auto()
            .gap(length(metrics.space_5))
            .children(
                self.header
                    .map(|header| div().px(length(metrics.space_3)).child(header)),
            )
            .children(groups)
            .children(self.footer.map(|footer| {
                div()
                    .mt_auto()
                    .border_t_1()
                    .border_color(color(palette.border))
                    .pt(length(metrics.space_4))
                    .px(length(metrics.space_3))
                    .child(footer)
            }));
        let drawer_id = ElementId::from((self.id.clone(), "drawer"));
        if !narrow {
            // A larger window closes the drawer.
            let drawer = OpenState::keyed(&drawer_id, OpenProps::default(), window, cx);
            OpenState::set(&drawer, false, window, cx);
            return div()
                .id(self.id.clone())
                .flex()
                .flex_col()
                .flex_none()
                .h_full()
                .w(length(256. * metrics.density_scale))
                .border_r_1()
                .border_color(color(palette.border))
                .child(
                    ScrollArea::new((self.id, "scroll"))
                        .track_scroll(&current.scroll)
                        .child(
                            div()
                                .flex()
                                .flex_col()
                                .min_h_full()
                                .p(length(metrics.space_4))
                                .child(nav),
                        ),
                );
        }
        let trigger = self.trigger.unwrap_or_else(|| {
            Button::new((self.id.clone(), "toggle"), self.trigger_label)
                .variant(crate::ButtonVariant::Secondary)
                .into()
        });
        let mut drawer = Drawer::new(drawer_id, self.label)
            .side(Side::Left)
            .trigger(trigger)
            .close_label(self.close_label);
        drawer.width = 320.;
        let beside_header = scope::values().beside_header;
        div()
            .id(self.id)
            .flex()
            .py(length(metrics.space_2))
            .pl(length(metrics.space_4))
            .when(!beside_header, |this| {
                this.w_full()
                    .pr(length(metrics.space_4))
                    .border_b_1()
                    .border_color(color(palette.border))
            })
            .child(drawer.child(nav))
    }
}

fn sidebar_group(
    id: ElementId,
    group: SidebarGroup,
    current: Option<&CurrentLink>,
    window: &mut Window,
    cx: &mut App,
) -> AnyElement {
    let theme = Theme::current(window, cx);
    let (palette, metrics) = (theme.palette, theme.metrics);
    let open = window.use_keyed_state((id.clone(), "open"), cx, |_, _| {
        group.default_open || group.links.iter().any(|link| link.current)
    });
    let is_open = *open.read(cx) || !group.collapsible;
    let progress = open_progress(&id, is_open, true, window, cx);
    let label_look = |label: Div| {
        label
            .flex()
            .w_full()
            .items_center()
            .justify_between()
            .gap(length(metrics.space_2))
            .min_h(length(metrics.target_size))
            .px(length(metrics.space_3))
            .py(length(metrics.space_1_5))
            .text_size(length(metrics.font_sm.large))
            .line_height(relative(metrics.line_height_normal))
            .font_weight(FontWeight(FONT_WEIGHT_SEMIBOLD))
    };
    let label = group.label.clone().map(|label| {
        if !group.collapsible {
            return label_look(div())
                .text_color(color(palette.text_muted))
                .child(label)
                .into_any_element();
        }
        let focus = scroll_focus(&id, window, cx);
        let strong = color(palette.text_strong);
        let ring = inner_ring(&id, metrics.radius_md, &theme, window, cx);
        base::Button::new((id.clone(), "label"))
            .track_focus(&focus)
            .accessibility_label(label.clone())
            .aria_expanded(is_open)
            .relative()
            .w_full()
            .rounded(length(metrics.radius_md))
            .cursor(CursorStyle::PointingHand)
            .text_color(color(palette.text_muted))
            .hover(move |style| style.text_color(strong))
            .on_click(move |_, _, cx| {
                open.update(cx, |open, cx| {
                    *open = !*open;
                    cx.notify();
                });
            })
            .child(label_look(div()).child(label).child(arrow(progress)))
            .children(ring)
            .into_any_element()
    });
    let links = group
        .links
        .into_iter()
        .enumerate()
        .map(|(index, link)| {
            sidebar_link(
                (id.clone(), format!("{index}")).into(),
                link,
                current,
                window,
                cx,
            )
        })
        .collect::<Vec<_>>();
    let list = div()
        .flex()
        .flex_col()
        .w_full()
        .gap(length(metrics.space_0_5))
        .when(progress < 1., |this| this.opacity(progress))
        .children(links);
    div()
        .id(id)
        .when_some(group.label, |this, label| {
            this.role(Role::Group).aria_label(label)
        })
        .flex_none()
        .children(label)
        .children(reveal(is_open, progress, list))
        .into_any_element()
}

fn sidebar_link(
    id: ElementId,
    link: LinkItem,
    current: Option<&CurrentLink>,
    window: &mut Window,
    cx: &mut App,
) -> AnyElement {
    let theme = Theme::current(window, cx);
    let (palette, metrics) = (theme.palette, theme.metrics);
    let focus = scroll_focus(&id, window, cx);
    let in_drawer = current.is_none();
    let marker = current
        .filter(|_| link.current)
        .map(|current| current.marker(link.label.clone()));
    let follow = link.follow();
    let hover = color(palette.surface_muted);
    let mut name = link.label.to_string();
    if let Some(badge) = &link.badge {
        name += " ";
        name += badge;
    }
    let ring = inner_ring(&id, metrics.radius_md, &theme, window, cx);
    base::Button::new(id)
        .role(Role::Link)
        .track_focus(&focus)
        .accessibility_label(name)
        .relative()
        .flex()
        .w_full()
        .justify_start()
        .items_center()
        .gap(length(metrics.space_3))
        .min_h(length(metrics.control_height_sm))
        .px(length(metrics.space_3))
        .py(length(metrics.space_1_5))
        .rounded(length(metrics.radius_md))
        .cursor(CursorStyle::PointingHand)
        .map(|this| {
            if link.current {
                this.a11y_synthetic_children(|node| {
                    node.parent_node().set_aria_current(AriaCurrent::Page);
                })
                .bg(color(palette.accent_soft))
                .text_color(color(palette.accent))
                .font_weight(FontWeight(FONT_WEIGHT_SEMIBOLD))
            } else {
                this.text_color(color(palette.text))
                    .hover(move |style| style.bg(hover))
            }
        })
        .on_click(move |event, window, cx| {
            if in_drawer {
                close_dialog(event, window, cx);
            }
            follow(event, window, cx);
        })
        .children(link.icon.map(|icon| Icon::new(icon).size(metrics.icon_5)))
        .child(div().flex_auto().min_w_0().child(link.label))
        .children(link.badge.map(|badge| Badge::new(badge).size(Size::Sm)))
        .children(ring)
        .children(marker)
        .into_any_element()
}
