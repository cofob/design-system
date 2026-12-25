use gpui::{
    App, ElementId, IntoElement, ParentElement as _, RenderOnce, SharedString, Styled as _, Window,
    div, prelude::FluentBuilder as _,
};

use crate::{
    components::{badge::pill, remove_button::remove_button, tone::Tone},
    theme::{Size, Theme, length},
};

type RemoveHandler = Box<dyn Fn(&mut Window, &mut App)>;

/// A label of an object that a person can remove.
#[derive(IntoElement)]
pub struct Tag {
    id: ElementId,
    label: SharedString,
    tone: Tone,
    size: Size,
    remove_label: SharedString,
    on_remove: Option<RemoveHandler>,
}

impl Tag {
    pub fn new(id: impl Into<ElementId>, label: impl Into<SharedString>) -> Self {
        Self {
            id: id.into(),
            label: label.into(),
            tone: Tone::default(),
            size: Size::default(),
            remove_label: "Remove".into(),
            on_remove: None,
        }
    }

    pub fn tone(mut self, tone: Tone) -> Self {
        self.tone = tone;
        self
    }

    pub fn size(mut self, size: Size) -> Self {
        self.size = size;
        self
    }

    /// The name of the remove button. The default is "Remove".
    pub fn remove_label(mut self, label: impl Into<SharedString>) -> Self {
        self.remove_label = label.into();
        self
    }

    /// Shows a remove button.
    pub fn on_remove(mut self, handler: impl Fn(&mut Window, &mut App) + 'static) -> Self {
        self.on_remove = Some(Box::new(handler));
        self
    }
}

impl RenderOnce for Tag {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let theme = Theme::current(window, cx);
        let metrics = theme.metrics;
        let color = self.tone.colors(theme.palette).text;
        let focus = window
            .use_keyed_state((self.id.clone(), "focus"), cx, |_, cx| cx.focus_handle())
            .read(cx)
            .clone();
        pill(self.tone, self.size, &theme, window)
            .when(self.size == Size::Md, |this| {
                this.py(length(metrics.space_0_5))
            })
            .child(div().min_w_0().child(gpui::Text::new(
                (self.id.clone(), "label").into(),
                self.label,
            )))
            .when_some(self.on_remove, |this, on_remove| {
                this.child(remove_button(
                    (self.id, "remove"),
                    self.remove_label,
                    &focus,
                    false,
                    color,
                    move |window, cx| on_remove(window, cx),
                    window,
                    cx,
                ))
            })
    }
}
