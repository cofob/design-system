use std::collections::BTreeMap;

use cofob_design_system::{
    DescriptionItem, DescriptionList, DescriptionListLayout, Gap, Meter, Stack,
};
use gpui::{ParentElement as _, SharedString};

use crate::{
    components::Panel,
    format,
    types::{Backup, BackupKind},
};

const COUNT: usize = 10;

pub fn storage(backups: &[Backup]) -> [Panel; 2] {
    let mut sizes: BTreeMap<&SharedString, u64> = BTreeMap::new();
    for backup in backups {
        *sizes.entry(&backup.service_id).or_default() += backup.size;
    }
    let mut sizes: Vec<(&SharedString, u64)> = sizes.into_iter().collect();
    sizes.sort_by_key(|(_, size)| std::cmp::Reverse(*size));
    let largest = sizes.first().map_or(1, |(_, size)| *size);
    let services = sizes.into_iter().take(COUNT).map(|(id, size)| {
        Meter::new(id.clone(), id.clone(), size as f64)
            .max(largest as f64)
            .value_label(format::bytes(size))
    });
    let kinds = BackupKind::ALL.iter().map(|kind| {
        let of_kind = backups.iter().filter(|backup| backup.kind == *kind);
        let (count, size) = of_kind.fold((0, 0), |(count, size), backup| {
            (count + 1, size + backup.size)
        });
        DescriptionItem::new(kind.name(), format!("{count}, {}", format::bytes(size)))
    });
    let list = DescriptionList::new("kinds")
        .layout(DescriptionListLayout::SideBySide)
        .divided(true)
        .term_width(128.);
    [
        Panel::new("Largest services").child(Stack::new().gap(Gap::Sm).children(services)),
        Panel::new("Kinds").child(kinds.fold(list, DescriptionList::item)),
    ]
}
