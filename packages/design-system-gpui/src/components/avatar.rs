use gpui::{
    App, ElementId, FontWeight, ImageSource, InteractiveElement as _, IntoElement, ObjectFit,
    ParentElement as _, RenderOnce, Role, SharedString, StatefulInteractiveElement as _,
    Styled as _, StyledImage as _, Window, div, img, prelude::FluentBuilder as _, relative,
};

use crate::{
    components::corner_badge::CornerBadge,
    theme::{Size, Theme, color, length},
    tokens::FONT_WEIGHT_BOLD,
};

/// The picture or the initials of a person.
#[derive(IntoElement)]
pub struct Avatar {
    id: ElementId,
    name: SharedString,
    alt: Option<SharedString>,
    image: Option<ImageSource>,
    size: Size,
    badge: CornerBadge,
    badge_label: Option<SharedString>,
}

impl Avatar {
    #[track_caller]
    pub fn new(name: impl Into<SharedString>) -> Self {
        Self {
            id: ElementId::CodeLocation(*std::panic::Location::caller()),
            name: name.into(),
            alt: None,
            image: None,
            size: Size::default(),
            badge: CornerBadge::default(),
            badge_label: None,
        }
    }

    /// The default is the place in the source code. Set it for avatars that you make in a loop.
    pub fn id(mut self, id: impl Into<ElementId>) -> Self {
        self.id = id.into();
        self
    }

    /// The initials stay visible until the image is loaded.
    pub fn image(mut self, image: impl Into<ImageSource>) -> Self {
        self.image = Some(image.into());
        self
    }

    /// The text for screen readers. The default is the name. Use an empty text next to the visible name.
    pub fn alt(mut self, alt: impl Into<SharedString>) -> Self {
        self.alt = Some(alt.into());
        self
    }

    pub fn size(mut self, size: Size) -> Self {
        self.size = size;
        self
    }

    /// A count, or `true` for a dot. Zero shows nothing.
    pub fn badge(mut self, badge: impl Into<CornerBadge>) -> Self {
        self.badge = badge.into();
        self
    }

    /// The text of the badge for screen readers.
    pub fn badge_label(mut self, label: impl Into<SharedString>) -> Self {
        self.badge_label = Some(label.into());
        self
    }
}

fn initials(name: &str) -> SharedString {
    let initials: String = name
        .split_whitespace()
        .take(2)
        .filter_map(|word| word.chars().next())
        .flat_map(char::to_uppercase)
        .collect();
    if initials.is_empty() {
        "?".into()
    } else {
        initials.into()
    }
}

impl RenderOnce for Avatar {
    fn render(self, window: &mut Window, cx: &mut App) -> impl IntoElement {
        let theme = Theme::current(window, cx);
        let (palette, metrics) = (theme.palette, theme.metrics);
        let (size, font_size) = match self.size {
            Size::Sm => (metrics.icon_8, metrics.font_xs),
            Size::Md => (metrics.icon_10, metrics.font_sm),
            Size::Lg => (metrics.icon_12, metrics.font_md),
        };
        let font_size = theme.font_size(font_size, window);
        let name = self.badge.name(
            self.alt.as_ref().unwrap_or(&self.name),
            self.badge_label.as_ref(),
        );
        let text = initials(&self.name);
        let face = move || {
            div()
                .flex()
                .size(length(size))
                .items_center()
                .justify_center()
                .rounded_full()
                .bg(color(palette.accent_soft))
                .text_color(color(palette.accent))
                .text_size(font_size)
                .font_weight(FontWeight(FONT_WEIGHT_BOLD))
                .line_height(relative(1.))
                .child(text.clone())
        };
        div()
            .id(self.id)
            .when(!name.is_empty(), |this| {
                this.role(Role::Image).aria_label(name)
            })
            .relative()
            .flex_none()
            .size(length(size))
            .map(|this| match self.image {
                None => this.child(face()),
                Some(image) => {
                    let loading = face.clone();
                    this.child(
                        img(image)
                            .size(length(size))
                            .rounded_full()
                            .bg(color(palette.accent_soft))
                            .object_fit(ObjectFit::Cover)
                            .with_loading(move || loading().into_any_element())
                            .with_fallback(move || face().into_any_element()),
                    )
                }
            })
            .children(self.badge.render((4., 0.), &theme))
    }
}

#[cfg(test)]
mod tests {
    use super::initials;

    #[test]
    fn takes_the_first_letters_of_two_words() {
        assert_eq!(initials("Grace Hopper"), "GH");
        assert_eq!(initials("  élodie "), "É");
        assert_eq!(initials("Ada King Lovelace"), "AK");
        assert_eq!(initials(""), "?");
    }
}
