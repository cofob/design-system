use cofob_design_system::{
    ButtonVariant, DropdownMenu, Icon, IconButton, IconButtonSize, MenuGroup, MenuItem,
};
use gpui::App;

use crate::{
    icons, router,
    store::Store,
    types::{Service, ServiceStatus},
};

/// Actions for one service, in the table and on its page.
pub fn service_menu(service: &Service, size: IconButtonSize) -> DropdownMenu {
    let id = service.id.clone();
    let running = service.status == ServiceStatus::Running;
    let name = format!("Actions for {id}");
    let trigger = IconButton::new("trigger", name)
        .icon(Icon::new(icons::ELLIPSIS))
        .variant(ButtonVariant::Ghost)
        .size(size);
    DropdownMenu::new(format!("menu {id}"), trigger)
        .item(MenuGroup::new([
            MenuItem::new("logs", "Logs"),
            MenuItem::new("variables", "Variables"),
        ]))
        .item(MenuGroup::new([
            MenuItem::new("deploy", "Deploy"),
            MenuItem::new("restart", "Restart").disabled(!running),
            MenuItem::new("toggle", if running { "Stop" } else { "Start" }),
            MenuItem::new("backup", "Back up now"),
        ]))
        .item(MenuGroup::new([
            MenuItem::new("delete", "Delete").destructive(true)
        ]))
        .on_select(move |action, _, cx: &mut App| match action.as_ref() {
            "deploy" => Store::deploy(id.clone(), cx),
            "restart" => Store::restart_services(vec![id.clone()], cx),
            "toggle" => Store::set_services_running(vec![id.clone()], !running, cx),
            "backup" => Store::create_backup(id.clone(), cx),
            "delete" => {
                if router::current(cx).segments().len() > 1 {
                    router::open("/services", cx);
                }
                Store::delete_services(vec![id.clone()], cx);
            }
            page => router::open(format!("/services/{id}/{page}"), cx),
        })
}
