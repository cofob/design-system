use cofob_design_system::{
    Avatar, Checkbox, Gap, List, ListItem, ListVariant, Size, Stack, Table, TableCell, TableColumn,
    TableHeaderTone, TableRow, Text, TextPart, TextTone,
};
use gpui::{ParentElement as _, SharedString, rems};

use crate::{
    components::{Panel, loaded, small_text},
    store::Store,
    types::{Permission, Role},
};

const fn texts(permission: Permission) -> (&'static str, &'static str) {
    match permission {
        Permission::Read => ("See services", "Status, traffic, and settings"),
        Permission::Logs => ("Read logs", "Live lines and downloads"),
        Permission::Deploy => ("Deploy", "Start, cancel, and roll back"),
        Permission::Variables => ("Change variables", "Secrets too"),
        Permission::Delete => ("Delete services", "With all backups"),
        Permission::Backup => ("Create backups", "By hand and by import"),
        Permission::Restore => ("Restore backups", "Replaces the data of a service"),
        Permission::Members => ("Manage members", "Invitations and roles"),
        Permission::Billing => ("Manage billing", "Payment method and invoices"),
    }
}

fn names(role: Role, store: &Store) -> Vec<SharedString> {
    let members = store
        .members
        .items()
        .iter()
        .filter(|member| member.role == role);
    let mut names: Vec<SharedString> = members.map(|member| member.name.clone()).collect();
    names.sort();
    names
}

/// A table with a checkbox for each right of each role.
pub fn access_table(store: &Store) -> Stack {
    loaded("access table", &store.access, |access| {
        let rows = Permission::ALL.iter().map(|&permission| {
            let (label, description) = texts(permission);
            let name = Stack::new()
                .gap(Gap::None)
                .child(gpui::Text::new(label.into(), label.into()))
                .child(small_text(description).id(description));
            let row = TableRow::new().cell(TextPart::element(label, name));
            Role::ALL.iter().fold(row, |row, &role| {
                let access = access.clone();
                let checkbox = Checkbox::new(format!("{label} {}", role.name()), "")
                    .accessibility_label(format!("{label}: {}", role.name()))
                    .checked(access.allows(role, permission))
                    // An owner always has all rights, so nobody can lock the team out.
                    .disabled(role == Role::Owner)
                    .on_checked_change(move |allowed, _, cx| {
                        let mut access = access.clone();
                        access.set(role, permission, allowed);
                        Store::change(cx, |store, cx| store.change_access(access, cx));
                    });
                row.cell(TableCell::element(checkbox))
            })
        });
        let table = Table::new("access", "Access of each role")
            .header_tone(TableHeaderTone::Muted)
            .striped(false)
            .min_width(rems(44.))
            .column(TableColumn::new("Action").row_header());
        let table = Role::ALL.iter().fold(table, |table, &role| {
            let count = names(role, store).len();
            table.column(TableColumn::new(format!("{} ({count})", role.name())).width(rems(8.)))
        });
        table.body(rows)
    })
}

/// What each role can do.
pub fn role_permissions(store: &Store) -> Vec<Panel> {
    let Some(access) = &store.access.data else {
        return Vec::new();
    };
    let panels = Role::ALL.iter().map(|&role| {
        let permissions = Permission::ALL.iter();
        let allowed: Vec<ListItem> = permissions
            .filter(|permission| access.allows(role, **permission))
            .map(|permission| ListItem::new(permission.name(), texts(*permission).0))
            .collect();
        let panel = Panel::new(role.name());
        if allowed.is_empty() {
            panel.child(Text::new("No rights").tone(TextTone::Muted))
        } else {
            panel.child(List::new(role.name()).label(role.name()).items(allowed))
        }
    });
    panels.collect()
}

/// Who has each role.
pub fn role_members(store: &Store) -> Vec<Panel> {
    let panels = Role::ALL.iter().filter_map(|&role| {
        let names = names(role, store);
        let items = names.iter().map(|name| {
            let avatar = Avatar::new(name.clone()).alt("").size(Size::Sm);
            ListItem::new(name.clone(), name.clone()).leading(avatar)
        });
        let list = List::new(role.name())
            .label(role.name())
            .variant(ListVariant::Plain);
        (!names.is_empty()).then(|| Panel::new(role.name()).child(list.items(items)))
    });
    panels.collect()
}
