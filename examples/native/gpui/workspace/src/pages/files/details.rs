use cofob_design_system::{
    Button, ButtonVariant, DescriptionItem, DescriptionList, DescriptionListLayout, Gap, Icon,
    Stack, TextEvent, TextField, TextFieldState,
};
use gpui::{
    AppContext as _, Context, Entity, IntoElement, ParentElement as _, Render, Window, div,
};

use crate::{
    components::{Attachment, SidePanel},
    format, icons,
    pages::text_field,
    router,
    store::Workspace,
    types::{Id, StoredFile},
};

/// A file in the panel.
pub struct FileDetails {
    pub id: Id,
    name: Entity<TextFieldState>,
    attachment: Entity<Attachment>,
}

impl FileDetails {
    pub fn new(file: &StoredFile, window: &mut Window, cx: &mut Context<Self>) -> Self {
        cx.observe(&Workspace::global(cx), |_, _, cx| cx.notify())
            .detach();
        let name = text_field(file.name.clone(), window, cx);
        cx.subscribe(&name, |this, name, event, cx| {
            let text = name.read(cx).value(cx).trim().to_string();
            // A file always has a name.
            if matches!(event, TextEvent::Change) && !text.is_empty() {
                Workspace::change(cx, |workspace, _| {
                    workspace.rename_file(&this.id, text.into());
                });
            }
        })
        .detach();
        Self {
            id: file.id.clone(),
            name,
            attachment: cx.new(|cx| Attachment::new(file, cx)),
        }
    }
}

impl Render for FileDetails {
    fn render(&mut self, _: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {
        let workspace = Workspace::get(cx);
        let Some(file) = workspace.file(&self.id).cloned() else {
            return div().into_any_element();
        };
        let list = DescriptionList::new("facts")
            .layout(DescriptionListLayout::SideBySide)
            .item(DescriptionItem::new("Size", format::bytes(file.size)))
            .item(DescriptionItem::new(
                "Added by",
                workspace.person(&file.author).name.clone(),
            ))
            .item(DescriptionItem::new(
                "Date",
                workspace.format().date_time(file.at),
            ));
        let id = self.id.clone();
        let delete = Button::new("delete", "Delete")
            .variant(ButtonVariant::Ghost)
            .start_icon(Icon::new(icons::TRASH_2))
            .on_click(move |_, _, cx| {
                router::open("/files", cx);
                Workspace::delete_file(&id, cx);
            });
        let title = file.name.clone();
        let save = Button::new("save", "Save a copy")
            .start_icon(Icon::new(icons::DOWNLOAD))
            .on_click(move |_, _, cx| file.save_copy(cx));
        SidePanel::new(title, |_, cx| router::open("/files", cx))
            .footer(delete)
            .footer(save)
            .child(
                Stack::new()
                    .gap(Gap::Lg)
                    .child(self.attachment.clone())
                    .child(TextField::new(&self.name).label("Name"))
                    .child(list),
            )
            .into_any_element()
    }
}
