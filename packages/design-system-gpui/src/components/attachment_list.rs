use std::rc::Rc;

use gpui::{
    AnyElement, App, ClickEvent, ElementId, FontWeight, ImageSource, InteractiveElement as _,
    IntoElement, ObjectFit, ParentElement as _, RenderOnce, Role, SharedString,
    StatefulInteractiveElement as _, Styled as _, StyledImage as _, UnderlineStyle, Window, div,
    img, prelude::FluentBuilder as _, px, relative,
};

use crate::{
    ButtonVariant, ByteUnits, Icon, IconButton, IconButtonSize,
    components::{
        cover_link::CoverLink,
        link_item::{Follow, follow},
        text_flow::line,
    },
    format_bytes, icons,
    theme::{Theme, color, length},
    tokens::{FONT_WEIGHT_MEDIUM, FONT_WEIGHT_SEMIBOLD},
};

/// A file in an [`AttachmentList`].
#[derive(Clone)]
pub struct Attachment {
    id: SharedString,
    name: SharedString,
    size: Option<u64>,
    thumbnail: Option<ImageSource>,
    href: Option<SharedString>,
    on_click: Option<Follow>,
    progress: Option<f64>,
    error: Option<SharedString>,
}

impl Attachment {
    pub fn new(id: impl Into<SharedString>, name: impl Into<SharedString>) -> Self {
        Self {
            id: id.into(),
            name: name.into(),
            size: None,
            thumbnail: None,
            href: None,
            on_click: None,
            progress: None,
            error: None,
        }
    }

    /// Size in bytes.
    pub fn size(mut self, size: u64) -> Self {
        self.size = Some(size);
        self
    }

    /// Small picture in place of the type of the file.
    pub fn thumbnail(mut self, thumbnail: impl Into<ImageSource>) -> Self {
        self.thumbnail = Some(thumbnail.into());
        self
    }

    /// Opens this address.
    pub fn href(mut self, href: impl Into<SharedString>) -> Self {
        self.href = Some(href.into());
        self
    }

    /// Runs when the person presses the file, for example to save it.
    pub fn on_click(
        mut self,
        handler: impl Fn(&ClickEvent, &mut Window, &mut App) + 'static,
    ) -> Self {
        self.on_click = Some(Rc::new(handler));
        self
    }

    /// The part of the upload that is done, from 0 to 100.
    pub fn progress(mut self, progress: f64) -> Self {
        self.progress = Some(progress);
        self
    }

    pub fn error(mut self, error: impl Into<SharedString>) -> Self {
        self.error = Some(error.into());
        self
    }
}

type Name = Rc<dyn Fn(&SharedString) -> SharedString>;
type ItemHandler = Rc<dyn Fn(&SharedString, &mut Window, &mut App)>;

/// The names of the buttons of an [`AttachmentList`]. They get the name of the file.
#[derive(Clone)]
pub struct AttachmentLabels {
    pub remove: Name,
    pub retry: Name,
}

impl Default for AttachmentLabels {
    fn default() -> Self {
        Self {
            remove: Rc::new(|name| format!("Remove {name}").into()),
            retry: Rc::new(|name| format!("Retry {name}").into()),
        }
    }
}

/// Files of a message, before or after it is sent.
#[derive(IntoElement)]
pub struct AttachmentList {
    id: ElementId,
    items: Vec<Attachment>,
    label: SharedString,
    labels: AttachmentLabels,
    on_remove: Option<ItemHandler>,
    on_retry: Option<ItemHandler>,
}

impl AttachmentList {
    pub fn new(id: impl Into<ElementId>, items: impl IntoIterator<Item = Attachment>) -> Self {
        Self {
            id: id.into(),
            items: items.into_iter().collect(),
            label: "Attachments".into(),
            labels: AttachmentLabels::default(),
            on_remove: None,
            on_retry: None,
        }
    }

    /// The name of the list for screen readers.
    pub fn label(mut self, label: impl Into<SharedString>) -> Self {
        self.label = label.into();
        self
    }

    pub fn labels(mut self, labels: AttachmentLabels) -> Self {
        self.labels = labels;
        self
    }

    /// Adds a remove button to each file. Gets the identifier.
    pub fn on_remove(
        mut self,
        handler: impl Fn(&SharedString, &mut Window, &mut App) + 'static,
    ) -> Self {
        self.on_remove = Some(Rc::new(handler));
        self
    }

    /// Adds a retry button to each file with an error. Gets the identifier.
    pub fn on_retry(
        mut self,
        handler: impl Fn(&SharedString, &mut Window, &mut App) + 'static,
    ) -> Self {
        self.on_retry = Some(Rc::new(handler));
        self
    }
}

/// The type of a file with at most four letters.
fn extension(name: &str) -> String {
    name.rsplit_once('.')
        .map(|(_, end)| end)
        .filter(|end| (1..=4).contains(&end.len()))
        .filter(|end| end.chars().all(|letter| letter.is_ascii_alphanumeric()))
        .map(str::to_uppercase)
        .unwrap_or_default()
}

impl RenderOnce for AttachmentList {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let theme = Theme::current(window, cx);
        let items: Vec<_> =
            self.items
                .into_iter()
                .map(|item| {
                    let id = ElementId::from((self.id.clone(), item.id.clone()));
                    let button = |name: &'static str, label: &Name, icon, handler: ItemHandler| {
                        let key = item.id.clone();
                        IconButton::new((id.clone(), name), label(&item.name))
                            .variant(ButtonVariant::Ghost)
                            .size(IconButtonSize::Sm)
                            .icon(Icon::new(icon))
                            .on_click(move |_, window, cx| handler(&key, window, cx))
                    };
                    let retry = self
                        .on_retry
                        .clone()
                        .filter(|_| item.error.is_some())
                        .map(|handler| button("retry", &self.labels.retry, icons::RETRY, handler));
                    let remove = self.on_remove.clone().map(|handler| {
                        button("remove", &self.labels.remove, icons::CROSS, handler)
                    });
                    let buttons = retry.into_iter().chain(remove).collect();
                    attachment(id, item, buttons, window, cx)
                })
                .collect();
        div()
            .id(self.id)
            .role(Role::List)
            .aria_label(self.label)
            .flex()
            .flex_wrap()
            .min_w_0()
            .gap(length(theme.metrics.space_2))
            .children(items)
    }
}

fn attachment(
    id: ElementId,
    item: Attachment,
    buttons: Vec<IconButton>,
    window: &mut Window,
    cx: &mut App,
) -> AnyElement {
    let theme = Theme::current(window, cx);
    let (palette, metrics) = (theme.palette, theme.metrics);
    let small = theme.font_size(metrics.font_xs, window);
    let side = length(metrics.icon_10);
    let radius = length(metrics.radius_sm);
    let picture = match item.thumbnail {
        Some(image) => img(image)
            .flex_none()
            .size(side)
            .rounded(radius)
            .object_fit(ObjectFit::Cover)
            .into_any_element(),
        None => div()
            .flex()
            .flex_none()
            .min_w(side)
            .h(side)
            .items_center()
            .justify_center()
            .px(px(2.))
            .rounded(radius)
            .bg(color(palette.accent_soft))
            .text_color(color(palette.accent))
            .text_size(length(11.))
            .font_weight(FontWeight(FONT_WEIGHT_SEMIBOLD))
            .child(extension(&item.name))
            .into_any_element(),
    };
    let link =
        (item.href.is_some() || item.on_click.is_some()).then(|| CoverLink::new(&id, window, cx));
    let hovered = link.as_ref().is_some_and(|link| link.hovered(cx));
    let cover = link.map(|link| {
        link.render(
            (id.clone(), "link").into(),
            item.name.clone(),
            metrics.radius_md,
            follow(item.href, item.on_click),
            window,
            cx,
        )
    });
    let strong = color(palette.text_strong);
    let mut name = div()
        .truncate()
        .text_color(strong)
        .font_weight(FontWeight(FONT_WEIGHT_MEDIUM))
        .child(item.name.clone());
    name.text_style().underline = hovered.then_some(UnderlineStyle {
        thickness: px(1.),
        color: Some(strong),
        wavy: false,
    });
    let progress = item.progress.filter(|progress| *progress < 100.);
    let error = item.error.is_some();
    let state = if let Some(error) = item.error {
        Some(
            div()
                .id((id.clone(), "error"))
                .role(Role::Alert)
                .aria_label(error.clone())
                .text_color(color(palette.danger))
                .text_size(small)
                .child(error)
                .into_any_element(),
        )
    } else if let Some(progress) = progress {
        let progress = progress.max(0.);
        Some(
            div()
                .id((id.clone(), "progress"))
                .role(Role::ProgressIndicator)
                .aria_label(item.name.clone())
                .aria_value(format!("{}%", progress.round()))
                .aria_numeric_value(progress)
                .aria_min_numeric_value(0.)
                .aria_max_numeric_value(100.)
                .h(length(metrics.icon_4 / 4.))
                .my(length(metrics.space_1))
                .rounded_full()
                .bg(color(palette.border))
                .child(
                    div()
                        .h_full()
                        .w(relative(progress as f32 / 100.))
                        .rounded_full()
                        .bg(color(palette.accent)),
                )
                .into_any_element(),
        )
    } else {
        item.size.map(|size| {
            let size = format_bytes(size as f64, ByteUnits::Decimal);
            line(
                (id.clone(), "size"),
                div().text_color(color(palette.text_muted)).text_size(small),
                size.into(),
            )
            .into_any_element()
        })
    };
    let last = buttons.is_empty();
    div()
        .id(id)
        .role(Role::ListItem)
        .aria_label(item.name)
        .relative()
        .flex()
        .min_w_0()
        .max_w_full()
        .items_center()
        .gap(length(metrics.space_2))
        .p(length(metrics.space_1))
        .border_1()
        .border_color(color(if error {
            palette.danger
        } else {
            palette.border
        }))
        .rounded(length(metrics.radius_md))
        .bg(color(palette.surface))
        .text_size(theme.font_size(metrics.font_sm, window))
        .line_height(relative(metrics.line_height_snug))
        .children(cover)
        .child(picture)
        .child(
            div()
                .flex()
                .flex_col()
                .min_w_0()
                .max_w(length(metrics.icon_4 * 14.))
                .when(last, |this| this.mr(length(metrics.space_2)))
                .child(name)
                .children(state),
        )
        .children((!last).then(|| div().flex().flex_none().children(buttons)))
        .into_any_element()
}

#[cfg(test)]
mod tests {
    use super::extension;

    #[test]
    fn the_type_is_short() {
        assert_eq!(extension("Route.pdf"), "PDF");
        assert_eq!(extension("Minutes.docx"), "DOCX");
        assert_eq!(extension("archive.backup"), "");
        assert_eq!(extension("README"), "");
    }
}
