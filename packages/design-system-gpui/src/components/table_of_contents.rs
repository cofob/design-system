use std::rc::Rc;

use gpui::{
    AnyElement, App, CursorStyle, ElementId, FontWeight, InteractiveElement as _, IntoElement,
    ParentElement as _, RenderOnce, Role, SharedString, StatefulInteractiveElement as _,
    Styled as _, Window, accesskit::AriaCurrent, div, prelude::FluentBuilder as _, px, relative,
};
use gpui_kit::base;

use crate::{
    components::{contents::ContentsTracker, value::value},
    focus_ring::{focus_ring, focus_visible},
    theme::{Theme, color, length},
    tokens::FONT_WEIGHT_SEMIBOLD,
};

/// A section in a [`TableOfContents`].
#[derive(Clone, Debug)]
pub struct ContentsItem {
    id: SharedString,
    label: SharedString,
    children: Vec<Self>,
}

impl ContentsItem {
    pub fn new(id: impl Into<SharedString>, label: impl Into<SharedString>) -> Self {
        Self {
            id: id.into(),
            label: label.into(),
            children: Vec::new(),
        }
    }

    pub fn child(mut self, item: Self) -> Self {
        self.children.push(item);
        self
    }
}

type ActiveHandler = Rc<dyn Fn(&Option<SharedString>, &mut Window, &mut App)>;

/// Links to the sections of a page. It marks the section that the person reads.
#[derive(IntoElement)]
pub struct TableOfContents {
    id: ElementId,
    items: Vec<ContentsItem>,
    label: SharedString,
    tracker: Option<ContentsTracker>,
    active_id: Option<Option<SharedString>>,
    default_active_id: Option<SharedString>,
    on_active_change: Option<ActiveHandler>,
}

impl TableOfContents {
    pub fn new(id: impl Into<ElementId>, items: impl IntoIterator<Item = ContentsItem>) -> Self {
        Self {
            id: id.into(),
            items: items.into_iter().collect(),
            label: "On this page".into(),
            tracker: None,
            active_id: None,
            default_active_id: None,
            on_active_change: None,
        }
    }

    pub fn label(mut self, label: impl Into<SharedString>) -> Self {
        self.label = label.into();
        self
    }

    /// Scrolls to the sections, and finds the section that the person reads.
    pub fn tracker(mut self, tracker: &ContentsTracker) -> Self {
        self.tracker = Some(tracker.clone());
        self
    }

    /// Without this value, the component keeps its own state.
    pub fn active_id(mut self, id: Option<impl Into<SharedString>>) -> Self {
        self.active_id = Some(id.map(Into::into));
        self
    }

    pub fn default_active_id(mut self, id: impl Into<SharedString>) -> Self {
        self.default_active_id = Some(id.into());
        self
    }

    pub fn on_active_change(
        mut self,
        handler: impl Fn(&Option<SharedString>, &mut Window, &mut App) + 'static,
    ) -> Self {
        self.on_active_change = Some(Rc::new(handler));
        self
    }
}

fn flatten(items: &[ContentsItem], level: usize, rows: &mut Vec<(ContentsItem, usize)>) {
    for item in items {
        rows.push((item.clone(), level));
        flatten(&item.children, level + 1, rows);
    }
}

impl RenderOnce for TableOfContents {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let theme = Theme::current(window, cx);
        let (palette, metrics) = (theme.palette, theme.metrics);
        let mut rows = Vec::new();
        flatten(&self.items, 0, &mut rows);
        let ids: Vec<SharedString> = rows.iter().map(|(item, _)| item.id.clone()).collect();

        let default = self.default_active_id;
        let (active, set_active) = value(&self.id, self.active_id, || default, window, cx);
        let on_active_change = self.on_active_change;
        let change = Rc::new(
            move |id: Option<SharedString>, window: &mut Window, cx: &mut App| {
                set_active(id.clone(), cx);
                if let Some(on_active_change) = &on_active_change {
                    on_active_change(&id, window, cx);
                }
            },
        );
        // The section that the scroll position gives, so that a default value stays until the person scrolls.
        let followed = window.use_keyed_state((self.id.clone(), "followed"), cx, |_, _| None);
        if let Some(tracker) = self.tracker.clone().filter(|tracker| tracker.knows(&ids)) {
            let change = change.clone();
            let ids = ids.clone();
            window.on_next_frame(move |window, cx| {
                let found = tracker.active(&ids);
                if *followed.read(cx) == Some(found.clone()) {
                    return;
                }
                let first = followed.read(cx).is_none();
                followed.update(cx, |followed, _| *followed = Some(found.clone()));
                if !(first && found.is_none()) {
                    change(found, window, cx);
                }
            });
        }

        let links: Vec<AnyElement> = rows
            .into_iter()
            .enumerate()
            .map(|(index, (item, level))| {
                let current = active.as_ref() == Some(&item.id);
                let id = ElementId::from((self.id.clone(), item.id.clone()));
                let focus = window
                    .use_keyed_state((id.clone(), "focus"), cx, |_, cx| cx.focus_handle())
                    .read(cx)
                    .clone();
                let strong = color(palette.text_strong);
                let line = metrics.font_sm.large * metrics.line_height_snug;
                let padding = metrics.space_1_5.max((metrics.target_size - line) / 2.);
                let tracker = self.tracker.clone();
                let change = change.clone();
                let link = base::Button::new(id)
                    .role(Role::Link)
                    .accessibility_label(item.label.clone())
                    .a11y_synthetic_children(move |node| {
                        if current {
                            node.parent_node().set_aria_current(AriaCurrent::Location);
                        }
                    })
                    .track_focus(&focus)
                    .w_full()
                    .justify_start()
                    .border_l_2()
                    .border_color(color(if current {
                        palette.accent
                    } else {
                        palette.border
                    }))
                    .py(length(padding))
                    .pr(length(metrics.space_3))
                    .pl(length(match level {
                        0 => metrics.space_3,
                        1 => metrics.space_6,
                        _ => metrics.space_6 + metrics.space_3,
                    }))
                    .line_height(relative(metrics.line_height_snug))
                    .text_color(color(if current {
                        palette.accent
                    } else {
                        palette.text_muted
                    }))
                    .when(current, |this| {
                        this.font_weight(FontWeight(FONT_WEIGHT_SEMIBOLD))
                    })
                    .when(!current, |this| {
                        this.hover(move |style| style.text_color(strong))
                    })
                    .cursor(CursorStyle::PointingHand)
                    .on_click({
                        let id = item.id.clone();
                        move |_, window, cx| {
                            match &tracker {
                                Some(tracker) if tracker.knows(std::slice::from_ref(&id)) => {
                                    tracker.scroll_to(&id);
                                }
                                _ => change(Some(id.clone()), window, cx),
                            }
                            window.refresh();
                        }
                    })
                    .child(div().min_w_0().child(item.label));
                div()
                    .id(("item", index))
                    .role(Role::ListItem)
                    .child(focus_ring(
                        link,
                        focus_visible(&focus, window),
                        length(metrics.radius_xs),
                        &theme,
                    ))
                    .into_any_element()
            })
            .collect();

        div()
            .id(self.id)
            .role(Role::Navigation)
            .aria_label(self.label.clone())
            .min_w_0()
            .text_size(length(metrics.font_sm.large))
            .line_height(relative(metrics.line_height_snug))
            .child(
                div()
                    .mb(length(metrics.space_2))
                    .text_color(color(palette.text_strong))
                    .font_weight(FontWeight(FONT_WEIGHT_SEMIBOLD))
                    .child(gpui::Text::new_inaccessible(self.label)),
            )
            .child(
                div()
                    .id("list")
                    .role(Role::List)
                    .min_h(px(0.))
                    .children(links),
            )
    }
}
