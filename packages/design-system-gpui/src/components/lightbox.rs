use std::{cell::Cell, rc::Rc};

use gpui::{
    AnyElement, App, Bounds, ClickEvent, ElementId, Entity, FocusHandle, ImageSource,
    InteractiveElement as _, IntoElement, KeyDownEvent, ObjectFit, ParentElement as _, Pixels,
    RenderOnce, Role, SharedString, StatefulInteractiveElement as _, Styled as _, StyledImage as _,
    Window, canvas, div, img, prelude::FluentBuilder as _, size,
};

use crate::{
    Button, ButtonVariant, Icon, MediaGrid, MediaItem, Spinner,
    components::{
        copy::announcement,
        link_item::Follow,
        media_grid::link,
        modal::{Modal, ModalPlace, enter, keyed_focus, modal},
        open_state::{OpenProps, OpenState},
        picture::load,
        text_flow::line,
    },
    icons,
    theme::{Theme, color, length, tabular_numbers},
    tokens::DURATION_NORMAL,
};

type IndexHandler = Rc<dyn Fn(Option<usize>, &mut Window, &mut App)>;
type Open = Rc<dyn Fn(usize, &mut Window, &mut App)>;
type Content = Rc<dyn Fn(&LightboxLinks, &mut Window, &mut App) -> AnyElement>;

/// Opens a picture of a [`Lightbox`] from its own content.
#[derive(Clone)]
pub struct LightboxLinks {
    id: ElementId,
    items: Rc<[MediaItem]>,
    open: Open,
}

impl LightboxLinks {
    /// Makes an element the link that opens the picture at this place.
    pub fn link(
        &self,
        index: usize,
        element: impl IntoElement,
        window: &mut Window,
        cx: &mut App,
    ) -> AnyElement {
        let name = self.items.get(index).map(|item| item.alt.clone());
        let radius = Theme::current(window, cx).metrics.radius_lg;
        link(
            (self.id.clone(), format!("link-{index}")).into(),
            name.unwrap_or_default(),
            element,
            radius,
            self.follow(index),
            window,
            cx,
        )
    }

    fn follow(&self, index: usize) -> Follow {
        let open = self.open.clone();
        Rc::new(move |_: &ClickEvent, window, cx| open(index, window, cx))
    }
}

/// Opens pictures in the whole window. Without own content it shows them in a [`MediaGrid`].
#[derive(IntoElement)]
pub struct Lightbox {
    id: ElementId,
    items: Rc<[MediaItem]>,
    content: Option<Content>,
    index: Option<Option<usize>>,
    on_index_change: Option<IndexHandler>,
    label: SharedString,
    close_label: SharedString,
    previous_label: SharedString,
    next_label: SharedString,
}

impl Lightbox {
    pub fn new(id: impl Into<ElementId>, items: impl IntoIterator<Item = MediaItem>) -> Self {
        Self {
            id: id.into(),
            items: items.into_iter().collect(),
            content: None,
            index: None,
            on_index_change: None,
            label: "Image viewer".into(),
            close_label: "Close".into(),
            previous_label: "Previous image".into(),
            next_label: "Next image".into(),
        }
    }

    /// Shows this in place of the grid. [`LightboxLinks::link`] makes the links that open the pictures.
    pub fn content<E: IntoElement>(
        mut self,
        content: impl Fn(&LightboxLinks, &mut Window, &mut App) -> E + 'static,
    ) -> Self {
        self.content = Some(Rc::new(move |links, window, cx| {
            content(links, window, cx).into_any_element()
        }));
        self
    }

    /// The open picture, counted from 0. None means closed.
    pub fn index(mut self, index: Option<usize>) -> Self {
        self.index = Some(index);
        self
    }

    pub fn on_index_change(
        mut self,
        handler: impl Fn(Option<usize>, &mut Window, &mut App) + 'static,
    ) -> Self {
        self.on_index_change = Some(Rc::new(handler));
        self
    }

    /// The accessible name of the viewer.
    pub fn label(mut self, label: impl Into<SharedString>) -> Self {
        self.label = label.into();
        self
    }

    pub fn close_label(mut self, label: impl Into<SharedString>) -> Self {
        self.close_label = label.into();
        self
    }

    pub fn previous_label(mut self, label: impl Into<SharedString>) -> Self {
        self.previous_label = label.into();
        self
    }

    pub fn next_label(mut self, label: impl Into<SharedString>) -> Self {
        self.next_label = label.into();
        self
    }
}

struct Shown {
    /// The open picture.
    index: Option<usize>,
    /// The last picture that a button or a key opened.
    announcement: SharedString,
}

impl RenderOnce for Lightbox {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let count = self.items.len();
        let shown = window.use_keyed_state((self.id.clone(), "shown"), cx, |_, _| Shown {
            index: None,
            announcement: SharedString::default(),
        });
        let controlled = self.index.is_some();
        let index = self
            .index
            .unwrap_or_else(|| shown.read(cx).index)
            .and_then(|index| Some(index.min(count.checked_sub(1)?)));
        let set: IndexHandler = {
            let (shown, on_change) = (shown.clone(), self.on_index_change.clone());
            Rc::new(move |index, window, cx| {
                if !controlled {
                    shown.update(cx, |shown, cx| {
                        shown.index = index;
                        cx.notify();
                    });
                }
                if let Some(on_change) = &on_change {
                    on_change(index, window, cx);
                }
            })
        };
        let state = OpenState::keyed(
            &self.id,
            OpenProps {
                open: Some(index.is_some()),
                default_open: false,
                on_change: Some({
                    let set = set.clone();
                    Rc::new(move |open, window, cx| {
                        if !open {
                            set(None, window, cx);
                        }
                    })
                }),
            },
            window,
            cx,
        );
        let close = keyed_focus(&self.id, "close-focus", window, cx);
        OpenState::sync(&state, &close, window, cx);

        let links = LightboxLinks {
            id: self.id.clone(),
            items: self.items.clone(),
            open: {
                let set = set.clone();
                Rc::new(move |index, window, cx| set(Some(index), window, cx))
            },
        };
        let content = match &self.content {
            Some(content) => content(&links, window, cx),
            None => {
                let items = self.items.iter().enumerate().map(|(index, item)| {
                    let mut item = item.clone();
                    item.on_click = Some(links.follow(index));
                    item
                });
                MediaGrid::new((self.id.clone(), "grid"))
                    .items(items)
                    .into_any_element()
            }
        };
        let layer = index.map(|index| {
            let view = self.view(index, &state, &close, &shown, &set, window, cx);
            modal(
                Modal {
                    id: self.id.clone(),
                    label: self.label.clone(),
                    description: Some(details(&self.items[index], index, count)),
                    state,
                    place: ModalPlace::Full,
                    size: (0., 0.),
                    alert: false,
                },
                view,
                window,
                cx,
            )
        });
        div()
            .id(self.id)
            .w_full()
            .min_w_0()
            .child(content)
            .children(layer)
    }
}

/// What screen readers say for a picture.
fn details(item: &MediaItem, index: usize, count: usize) -> SharedString {
    let mut parts = vec![item.alt.to_string()];
    parts.extend(
        item.caption
            .as_ref()
            .filter(|caption| **caption != item.alt)
            .map(ToString::to_string),
    );
    if count > 1 {
        parts.push(format!("{} / {count}", index + 1));
    }
    parts.retain(|part| !part.is_empty());
    parts.join(", ").into()
}

/// The place of a whole picture in the middle of an area.
fn contained(area: Bounds<Pixels>, ratio: f32) -> Bounds<Pixels> {
    let width = area.size.width.min(area.size.height * ratio);
    Bounds::centered_at(area.center(), size(width, width / ratio))
}

fn full_image(item: &MediaItem) -> ImageSource {
    item.full_image
        .clone()
        .unwrap_or_else(|| item.image.clone())
}

impl Lightbox {
    #[expect(clippy::too_many_arguments, reason = "the parts of one state")]
    fn view(
        &self,
        index: usize,
        state: &Entity<OpenState>,
        close_focus: &FocusHandle,
        shown: &Entity<Shown>,
        set: &IndexHandler,
        window: &mut Window,
        cx: &mut App,
    ) -> AnyElement {
        let theme = Theme::current(window, cx);
        let (palette, metrics) = (theme.palette, theme.metrics);
        let count = self.items.len();
        let item = &self.items[index];
        let step = |forward: bool| {
            let next = if forward {
                (index + 1) % count
            } else {
                (index + count - 1) % count
            };
            let (set, shown) = (set.clone(), shown.clone());
            let text = details(&self.items[next], next, count);
            move |window: &mut Window, cx: &mut App| {
                shown.update(cx, |shown, _| shown.announcement = text.clone());
                set(Some(next), window, cx);
            }
        };
        let side = metrics.control_height_md;
        let button = |id: &'static str, label: &SharedString| {
            let mut button =
                Button::new((self.id.clone(), id), label.clone()).variant(ButtonVariant::Ghost);
            button.look.square = Some((side, metrics.radius_md));
            button
        };
        let arrow = |id: &'static str, label: &SharedString, icon: &'static str, forward: bool| {
            let step = step(forward);
            button(id, label)
                .start_icon(Icon::new(icon).size(metrics.icon_3))
                .on_click(move |_, window, cx| step(window, cx))
        };
        let dismiss = {
            let state = state.clone();
            move |window: &mut Window, cx: &mut App| OpenState::dismiss(&state, window, cx)
        };
        let close = {
            let dismiss = dismiss.clone();
            let mut close = button("close", &self.close_label)
                .start_icon(Icon::new(icons::CROSS).size(metrics.icon_3))
                .on_click(move |_, window, cx| dismiss(window, cx));
            close.look.focus = Some(close_focus.clone());
            close
        };
        let spinner = (self.id.clone(), "spinner");
        let picture = enter(
            (self.id.clone(), format!("picture-{index}")).into(),
            div()
                .id("picture")
                .role(Role::Image)
                .aria_label(item.alt.clone())
                .size_full()
                .child(
                    img(full_image(item))
                        .size_full()
                        .object_fit(ObjectFit::Contain)
                        .with_loading(move || {
                            div()
                                .size_full()
                                .flex()
                                .items_center()
                                .justify_center()
                                .child(Spinner::new(spinner.clone()))
                                .into_any_element()
                        }),
                ),
            DURATION_NORMAL,
            cx,
            |picture, _| picture,
        );
        // The pictures next to it load now.
        for next in [(index + 1) % count, (index + count - 1) % count] {
            load(&full_image(&self.items[next]), window, cx);
        }
        let ratio = load(&full_image(item), window, cx).map(|image| {
            let size = image.size(0);
            size.width.0 as f32 / size.height.0 as f32
        });
        let stage = Rc::new(Cell::new(Bounds::default()));
        let bar = div()
            .flex()
            .flex_none()
            .items_center()
            .gap(length(metrics.space_3))
            .map(|this| {
                let caption = item
                    .caption
                    .clone()
                    .map(|caption| line("caption", div().text_center(), caption.into()));
                let counter = (count > 1).then(|| {
                    line(
                        "counter",
                        div()
                            .text_center()
                            .text_color(color(palette.text_muted))
                            .text_size(theme.font_size(metrics.font_sm, window))
                            .font_features(tabular_numbers()),
                        format!("{} / {count}", index + 1).into(),
                    )
                });
                let place = || div().flex_none().size(length(side));
                let (previous, next) = if count > 1 {
                    (
                        Some(arrow(
                            "previous",
                            &self.previous_label,
                            icons::CHEVRON_LEFT,
                            false,
                        )),
                        Some(arrow("next", &self.next_label, icons::CHEVRON_RIGHT, true)),
                    )
                } else {
                    (None, None)
                };
                this.child(place().children(previous))
                    .child(div().flex_1().min_w_0().children(caption).children(counter))
                    .child(place().children(next))
            });
        let (previous, next) = (step(false), step(true));
        div()
            .id("view")
            .relative()
            .size_full()
            .flex()
            .flex_col()
            .gap(length(metrics.space_3))
            .p(length(metrics.space_3))
            .bg(color(palette.canvas))
            .when(count > 1, |this| {
                this.on_key_down(move |event: &KeyDownEvent, window, cx| {
                    if event.keystroke.modifiers.modified() {
                        return;
                    }
                    match event.keystroke.key.as_str() {
                        "left" => previous(window, cx),
                        "right" => next(window, cx),
                        _ => return,
                    }
                    cx.stop_propagation();
                })
            })
            .child(div().flex().flex_none().justify_end().child(close))
            .child(
                div()
                    .id("stage")
                    .relative()
                    .flex_1()
                    .min_h_0()
                    .w_full()
                    // A click next to the picture closes the viewer.
                    .on_click({
                        let stage = stage.clone();
                        move |event: &ClickEvent, window, cx| {
                            if ratio.is_some_and(|ratio| {
                                !contained(stage.get(), ratio).contains(&event.position())
                            }) {
                                dismiss(window, cx);
                            }
                        }
                    })
                    .child(picture)
                    .child(
                        canvas(move |bounds, _, _| stage.set(bounds), |_, (), _, _| {})
                            .absolute()
                            .top_0()
                            .left_0()
                            .size_full(),
                    ),
            )
            .child(bar)
            .child(announcement(
                (self.id.clone(), "announcement").into(),
                shown.read(cx).announcement.clone(),
            ))
            .into_any_element()
    }
}
