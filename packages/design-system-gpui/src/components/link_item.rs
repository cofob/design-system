use std::rc::Rc;

use gpui::{App, ClickEvent, SharedString, Window};

use crate::{Badge, Icon};

pub(crate) type Follow = Rc<dyn Fn(&ClickEvent, &mut Window, &mut App)>;

/// A link of a navigation component.
#[derive(Clone)]
pub struct LinkItem {
    pub(crate) label: SharedString,
    pub(crate) href: Option<SharedString>,
    pub(crate) current: bool,
    pub(crate) icon: Option<Rc<[u8]>>,
    pub(crate) badge: Option<SharedString>,
    pub(crate) on_click: Option<Follow>,
}

impl LinkItem {
    pub fn new(label: impl Into<SharedString>) -> Self {
        Self {
            label: label.into(),
            href: None,
            current: false,
            icon: None,
            badge: None,
            on_click: None,
        }
    }

    /// The system opens this address, usually in the browser. For a page of the application, use
    /// [`LinkItem::on_click`].
    pub fn href(mut self, href: impl Into<SharedString>) -> Self {
        self.href = Some(href.into());
        self
    }

    pub fn on_click(
        mut self,
        handler: impl Fn(&ClickEvent, &mut Window, &mut App) + 'static,
    ) -> Self {
        self.on_click = Some(Rc::new(handler));
        self
    }

    /// Marks the page that the application shows.
    pub fn current(mut self, current: bool) -> Self {
        self.current = current;
        self
    }

    /// The text of an SVG file. Only [`crate::Sidebar`] shows it.
    pub fn icon(mut self, icon: impl AsRef<[u8]>) -> Self {
        self.icon = Some(icon.as_ref().into());
        self
    }

    /// A short text after the label. Only [`crate::Sidebar`] shows it.
    pub fn badge(mut self, badge: impl Into<SharedString>) -> Self {
        self.badge = Some(badge.into());
        self
    }

    pub(crate) fn follow(&self) -> Follow {
        follow(self.href.clone(), self.on_click.clone())
    }
}

/// What a click on a link does.
pub(crate) fn follow(href: Option<SharedString>, on_click: Option<Follow>) -> Follow {
    Rc::new(move |event, window, cx| {
        if let Some(on_click) = &on_click {
            on_click(event, window, cx);
        }
        if let Some(href) = &href {
            cx.open_url(href);
        }
    })
}
