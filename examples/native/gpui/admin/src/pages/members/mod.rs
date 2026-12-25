mod access;
mod invite;
mod table;

use cofob_design_system::{Button, TabNav, TextFieldState};
use gpui::{
    App, AppContext as _, Context, Entity, IntoElement, ParentElement as _, Render, Window,
};

use self::invite::InviteDialog;
use super::search_field;
use crate::{
    components::{Columns, Page, link_item},
    router::{self, set_query},
    store::Store,
};

pub struct Members {
    search: Entity<TextFieldState>,
    invite: Entity<InviteDialog>,
}

impl Members {
    pub fn new(window: &mut Window, cx: &mut Context<Self>) -> Self {
        Self {
            search: search_field(window, cx),
            invite: cx.new(|cx| InviteDialog::new(window, cx)),
        }
    }

    pub fn focus_search(&self, window: &mut Window, cx: &mut App) {
        if router::current(cx).path == "/members" {
            self.search
                .update(cx, |search, cx| search.focus(window, cx));
        }
    }
}

impl Render for Members {
    fn render(&mut self, _: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {
        let store = Store::get(cx);
        let route = router::current(cx);
        let access = route.path == "/members/access";
        let tabs = [
            link_item("Members", "/members").current(!access),
            link_item("Access", "/members/access").current(access),
        ];
        let columns = if access {
            let columns = Columns::default().child(access::access_table(store));
            access::role_members(store)
                .into_iter()
                .fold(columns, Columns::side)
        } else {
            let columns =
                Columns::default().child(table::member_table(&self.search, &route, store));
            access::role_permissions(store)
                .into_iter()
                .fold(columns, Columns::side)
        };
        let page = Page::new(if access { "Access" } else { "Members" });
        let page = if access {
            page
        } else {
            let invite = Button::new("invite", "Invite");
            page.action(invite.on_click(|_, _, cx| set_query(&[("dialog", "invite")], cx)))
        };
        page.child(TabNav::new("tabs", "Pages of the team", tabs))
            .child(columns)
            .child(self.invite.clone())
    }
}
