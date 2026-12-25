use cofob_design_system::{
    Avatar, Badge, ButtonVariant, Choice, EmptyState, Gap, Grid, Icon, IconButton, IconButtonSize,
    Inline, SearchField, Select, Size, Stack, Table, TableBody, TableCell, TableColumn, TableEmpty,
    TableHeaderTone, TableRow, TableSkeleton, TextFieldState, TextPart, Tone, Tooltip,
};
use gpui::{Entity, ParentElement as _, rems};

use crate::{
    components::{load_error, small_text},
    icons,
    router::{Route, set_query},
    store::Store,
    types::{Member, Role},
};

pub fn member_table(search: &Entity<TextFieldState>, route: &Route, store: &Store) -> Stack {
    let (text, role) = (route.get("q").to_lowercase(), route.get("role"));
    let resource = &store.members;
    let mut members: Vec<&Member> = resource
        .items()
        .iter()
        .filter(|member| {
            format!("{} {}", member.name, member.email)
                .to_lowercase()
                .contains(&text)
        })
        .filter(|member| role.is_empty() || role == member.role.name())
        .collect();
    members.sort_by(|a, b| a.invited.cmp(&b.invited).then_with(|| a.name.cmp(&b.name)));

    let roles = Role::ALL
        .iter()
        .map(|role| Choice::new(role.name(), role.name()));
    let filters = Grid::new("filters")
        .columns(4)
        .min_column_width(160.)
        .gap(Gap::Sm)
        .child(SearchField::new(search).label("Search"))
        .child(
            Select::new("role")
                .label("Role")
                .options([Choice::new("", "All roles")].into_iter().chain(roles))
                .value(role)
                .on_value_change(|role, _, cx| set_query(&[("role", role)], cx)),
        );
    let error = resource.error.as_ref().map(|error| {
        load_error(
            "The members did not load",
            error,
            resource.loading,
            |_, cx| {
                Store::change(cx, |store, cx| store.load::<Vec<Member>>(cx));
            },
        )
    });
    let body = if resource.data.is_none() {
        TableSkeleton::new().rows(8).label("Loading members").into()
    } else if members.is_empty() {
        let text = "No members match the filters";
        TableEmpty::new(TextPart::element(text, EmptyState::new(text))).into()
    } else {
        let rows = members.into_iter().map(|member| row(member, store));
        TableBody::from(rows.collect::<Vec<_>>())
    };
    let table = (resource.data.is_some() || error.is_none()).then(|| {
        Table::new("members", "Members")
            .header_tone(TableHeaderTone::Muted)
            .striped(false)
            .min_width(rems(56.))
            .column(TableColumn::new("Name").row_header())
            .column(TableColumn::new("Role").width(rems(10.)).controls())
            .column(TableColumn::new("Services").width(rems(6.)))
            .column(TableColumn::new("Two-factor").width(rems(7.)))
            .column(TableColumn::new("Last active").width(rems(11.)))
            .column(TableColumn::new("Actions").width(rems(5.)).controls())
            .body(body)
    });
    Stack::new().child(filters).children(error).children(table)
}

fn row(member: &Member, store: &Store) -> TableRow {
    let Member {
        id,
        name,
        email,
        invited,
        ..
    } = member;
    let avatar = Avatar::new(name.clone())
        .id(format!("avatar {id}"))
        .size(Size::Sm)
        .badge(member.online)
        .badge_label("online");
    let texts = Stack::new()
        .gap(Gap::None)
        .child(gpui::Text::new(format!("name {id}").into(), name.clone()))
        .children((!invited).then(|| small_text(email.clone()).id(format!("email {id}"))));
    let person = Inline::new()
        .gap(Gap::Sm)
        .wrap(false)
        .child(avatar)
        .child(texts);

    let changed = member.clone();
    let role = Select::new(format!("role {id}"))
        .accessibility_label(format!("Role of {name}"))
        .size(Size::Sm)
        .options(Role::ALL.iter().map(|role| (role.name(), role.name())))
        .value(member.role.name())
        .on_value_change(move |role, _, cx| {
            let role = Role::find(role).unwrap_or(Role::Viewer);
            Store::update_member(
                Member {
                    role,
                    ..changed.clone()
                },
                cx,
            )
            .detach();
        });

    let services = if member.service_ids.is_empty() {
        TableCell::from("all")
    } else {
        let count = member.service_ids.len().to_string();
        let text = gpui::Text::new(format!("count {id}").into(), count.clone().into());
        let names = member.service_ids.join(", ");
        let label = format!("Services of {name}: {count}");
        TableCell::element(Tooltip::new(format!("names {id}"), names, text).focusable(label))
    };
    let two_factor = match (invited, member.two_factor) {
        (true, _) => TableCell::from(""),
        (false, true) => TableCell::from("on"),
        (false, false) => Badge::new("off")
            .id(format!("two-factor {id}"))
            .tone(Tone::Warning)
            .into(),
    };
    let ago = store
        .format()
        .ago(format!("active {id}"), member.last_active_at);
    let active = if *invited {
        let invited = gpui::Text::new(format!("invited {id}").into(), "invited".into());
        TableCell::element(Inline::new().gap(Gap::Xs).child(invited).child(ago))
    } else if member.online {
        TableCell::from("online")
    } else {
        TableCell::from(ago)
    };
    let label = if *invited {
        format!("Withdraw the invitation for {email}")
    } else {
        format!("Remove {name}")
    };
    let removed = member.clone();
    let remove = IconButton::new(format!("remove {id}"), label)
        .icon(Icon::new(icons::X))
        .size(IconButtonSize::Sm)
        .variant(ButtonVariant::Ghost)
        .on_click(move |_, _, cx| Store::remove_member(&removed, cx));
    TableRow::new()
        .cell(TextPart::element(name.clone(), person))
        .cell(TableCell::element(role))
        .cell(services)
        .cell(two_factor)
        .cell(active)
        .cell(TableCell::element(remove))
}
