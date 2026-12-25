use cofob_design_system::{
    AppShell, Button, ButtonVariant, CommandGroup, CommandItem, CommandPalette, Heading,
    HeadingSize, Icon, IconButton, Inline, Kbd, LinkItem, Navbar, NavbarCollapse, Popover, Sidebar,
    SidebarGroup, Size, Stack, Text, Theme, Tone, length, tokens::CONTENT_DEFAULT,
};
use gpui::{
    AnyElement, AnyView, App, Context, Global, InteractiveElement as _, IntoElement,
    ParentElement as _, Render, ScrollHandle, SharedString, Styled as _, Window, div,
};

use crate::{
    component_page::component_page,
    controls::{color_mode_control, density_control},
    docs::{Component, Progress, docs},
    document_pages,
    icons::MENU,
    pages::PAGES,
    place::{PageLink, Place, components, documents, missing},
    text::Navigator,
};

/// The component with the open page. The examples take their code from it.
pub(crate) struct OpenComponent(pub(crate) &'static Component);

impl Global for OpenComponent {}

/// The showroom app: the documentation, the list of components, and the theme.
pub struct Gallery {
    place: Place,
    /// The live examples of a component.
    examples: Option<AnyView>,
    scroll: ScrollHandle,
    navigator: Navigator,
    on_open: fn(&str),
}

impl Gallery {
    /// `on_open` gets the identifier of each page that opens.
    pub fn new(
        place: Place,
        on_open: fn(&str),
        window: &mut Window,
        cx: &mut Context<Self>,
    ) -> Self {
        let gallery = cx.weak_entity();
        let navigator = Navigator::new(move |place, window, cx| {
            gallery
                .update(cx, |gallery, cx| gallery.open(place, window, cx))
                .ok();
        });
        Self {
            place,
            examples: examples(place, window, cx),
            scroll: ScrollHandle::new(),
            navigator,
            on_open,
        }
    }

    pub fn open(&mut self, place: Place, window: &mut Window, cx: &mut Context<Self>) {
        self.place = place;
        self.examples = examples(place, window, cx);
        self.scroll = ScrollHandle::new();
        (self.on_open)(place.id());
        cx.notify();
    }

    fn link(&self, label: impl Into<SharedString>, place: Place) -> LinkItem {
        let navigator = self.navigator.clone();
        LinkItem::new(label)
            .current(place == self.place)
            .on_click(move |_, window, cx| navigator.open(place, window, cx))
    }

    fn sidebar(&self) -> Sidebar {
        let link = |(name, place)| self.link(name, place);
        let documents = docs().map(|_| SidebarGroup::new(documents().into_iter().map(link)));
        let groups = components().into_iter().map(|(label, links)| {
            SidebarGroup::new(links.into_iter().map(link))
                .label(label)
                .collapsible(true)
        });
        Sidebar::new("pages")
            .label("Pages")
            .trigger(
                IconButton::new("open-pages", "Pages")
                    .icon(Icon::new(MENU))
                    .tone(Tone::Neutral)
                    .variant(ButtonVariant::Ghost),
            )
            .close_label("Close pages")
            .groups(documents.into_iter().chain(groups))
    }

    /// Finds a page by its name and its description.
    fn search(&self) -> CommandPalette {
        let navigator = self.navigator.clone();
        let group = |label: SharedString, links: Vec<PageLink>| {
            let items = links.into_iter().map(|(name, place)| {
                let item = CommandItem::new(place.id(), name);
                match component(place) {
                    Some(component) => item.description(about(component)),
                    None => item,
                }
            });
            CommandGroup::new(label, items)
        };
        [("Documentation".into(), documents())]
            .into_iter()
            .chain(components())
            .chain([("Not available on gpui".into(), missing())])
            .filter(|(_, links)| !links.is_empty())
            .map(|(label, links)| group(label, links))
            .fold(CommandPalette::new("search"), CommandPalette::group)
            .label("Search")
            .placeholder("Search pages")
            .empty_label("No pages found")
            .close_label("Close search")
            .trigger(
                Button::new("search", "Search")
                    .end_icon(Kbd::shortcut("mod+k"))
                    .variant(ButtonVariant::Secondary)
                    .size(Size::Sm),
            )
            .shortcut("mod+k")
            .on_select(move |id, window, cx| {
                if let Some(place) = Place::find(id) {
                    navigator.open(place, window, cx);
                }
            })
    }

    fn title(&self) -> SharedString {
        let title = |id: &str| {
            PAGES
                .iter()
                .find(|page| page.id == id)
                .map(|page| page.title)
        };
        match self.place {
            Place::Start => "cofob design system".into(),
            Place::Component(id) => component(self.place)
                .map(|component| component.name.clone())
                .unwrap_or_else(|| title(id).unwrap_or_default().into()),
            place => place.title().unwrap_or_default().into(),
        }
    }

    fn content(&self, window: &Window, cx: &App) -> Vec<AnyElement> {
        let Some(docs) = docs() else {
            let hint =
                "Run \"npm run docs:native\" and build the gallery again to see the documentation.";
            let examples = self.examples.clone().map(IntoElement::into_any_element);
            return [Text::new(hint).into_any_element()]
                .into_iter()
                .chain(examples)
                .collect();
        };
        let navigator = &self.navigator;
        let blocks = |blocks| vec![navigator.blocks(blocks).into_any_element()];
        match self.place {
            Place::Start => document_pages::start(docs, navigator),
            Place::Installation => blocks(&docs.installation),
            Place::Rules => blocks(&docs.rules),
            Place::Foundations => document_pages::foundations(docs, window, cx),
            Place::Accessibility => blocks(&docs.accessibility),
            Place::Examples => document_pages::examples(docs),
            Place::Component(_) => component(self.place)
                .map(|component| component_page(docs, component, self.examples.clone(), navigator))
                .unwrap_or_default(),
        }
    }
}

fn component(place: Place) -> Option<&'static Component> {
    docs()?
        .components()
        .find(|component| place == Place::Component(&component.slug))
}

/// The text under the name in the search.
fn about(component: &Component) -> String {
    if component.states[0].state != Progress::Done {
        return "Not available on gpui.".into();
    }
    let spans = component.description.iter();
    spans.map(|span| span.text.as_str()).collect()
}

fn examples(place: Place, window: &mut Window, cx: &mut App) -> Option<AnyView> {
    if let Some(component) = component(place) {
        cx.set_global(OpenComponent(component));
    }
    let page = PAGES
        .iter()
        .find(|page| place == Place::Component(page.id))?;
    Some((page.open)(window, cx))
}

impl Render for Gallery {
    fn render(&mut self, window: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {
        let metrics = Theme::current(window, cx).metrics;
        let color_mode = color_mode_control("color-mode", cx);
        let density = density_control("density", cx);
        // The sidebar is a drawer at the same width.
        let narrow = window.viewport_size().width < length(768.).to_pixels(window.rem_size());
        let actions = Inline::new().wrap(false).child(self.search());
        let actions = if narrow {
            let trigger = Button::new("open-theme", "Theme")
                .variant(ButtonVariant::Secondary)
                .size(Size::Sm);
            let controls = Stack::new()
                .child(color_mode.label_hidden(false))
                .child(density.label_hidden(false));
            actions.child(Popover::new("theme", trigger).child(controls))
        } else {
            actions.child(color_mode).child(density)
        };

        AppShell::new("gallery")
            .full_height(true)
            .track_scroll(&self.scroll)
            .header(
                Navbar::new("header", "cofob design system")
                    .sticky(true)
                    .collapse_at(NavbarCollapse::Never)
                    .actions(actions),
            )
            .sidebar(self.sidebar())
            .child(
                div()
                    .id(self.place.id())
                    .flex()
                    .flex_col()
                    .gap(length(metrics.space_6))
                    .p(length(metrics.space_6))
                    .max_w(length(CONTENT_DEFAULT))
                    .child(Heading::new(self.title()).level(1).size(HeadingSize::Xl))
                    .children(self.content(window, cx)),
            )
    }
}
