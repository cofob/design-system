use cofob_design_system::{Meter, Stack};
use gpui::ParentElement as _;

use crate::{components::loaded, format, store::Store, types::MEMORY_LIMIT};

const STORAGE_LIMIT: u64 = 200_000_000_000;
const SERVICE_LIMIT: u32 = 60;
const MEMBER_LIMIT: u32 = 15;

fn meter(label: &'static str, value: f64, max: f64, text: fn(f64) -> String) -> Meter {
    Meter::new(label, label, value)
        .max(max)
        .low(max * 0.8)
        .high(max * 0.95)
        .optimum(0.)
        .value_label(format!("{} of {}", text(value), text(max)))
}

pub fn quotas(store: &Store) -> Stack {
    let number: fn(f64) -> String = |value| format::number(value);
    let services = loaded("services", &store.services, |services| {
        let sizes = services.iter().map(|service| &service.settings);
        let memory: u32 = sizes.map(|size| size.instances * size.memory).sum();
        Stack::new()
            .child(meter(
                "Services",
                services.len() as f64,
                SERVICE_LIMIT.into(),
                number,
            ))
            .child(meter(
                "Memory",
                memory.into(),
                MEMORY_LIMIT.into(),
                |value| format::memory(value as u32),
            ))
    });
    let backups = loaded("backups", &store.backups, |backups| {
        let size: u64 = backups.iter().map(|backup| backup.size).sum();
        meter("Backups", size as f64, STORAGE_LIMIT as f64, |value| {
            format::bytes(value as u64)
        })
    });
    let members = loaded("members", &store.members, |members| {
        meter("Members", members.len() as f64, MEMBER_LIMIT.into(), number)
    });
    Stack::new().child(services).child(backups).child(members)
}
