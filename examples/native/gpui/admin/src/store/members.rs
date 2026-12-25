use cofob_design_system::{Toast, Tone};
use gpui::{App, Task};

use super::{Store, resource::Removal};
use crate::{
    server::{CURRENT_MEMBER, Result},
    types::{Invitation, Member},
};

impl Store {
    pub fn current_member(&self) -> Option<&Member> {
        self.members
            .items()
            .iter()
            .find(|member| member.id == CURRENT_MEMBER)
    }

    pub fn member_name(&self, id: &str) -> gpui::SharedString {
        let member = self.members.items().iter().find(|member| member.id == id);
        member.map_or_else(|| id.to_string().into(), |member| member.name.clone())
    }

    pub fn update_member(member: Member, cx: &mut App) -> Task<bool> {
        let failure = format!("{} did not change", member.name);
        Self::change(cx, |store, cx| {
            store.change_items(vec![member.clone()], failure, cx, |server| {
                server.update_member(member)
            })
        })
    }

    pub fn invite_members(invitation: Invitation, cx: &mut App) -> Task<Result<()>> {
        Self::change(cx, |store, cx| {
            let request = store.request(cx, |server, _| server.invite(invitation));
            cx.spawn(async move |this, cx| {
                let invited = request.await?;
                let title = match invited.len() {
                    1 => "1 invitation sent".to_string(),
                    count => format!("{count} invitations sent"),
                };
                this.update(cx, |this, cx| {
                    this.put_items(invited, cx);
                    this.show_toast(Toast::new(title).tone(Tone::Success), cx);
                })
                .ok();
                Ok(())
            })
        })
    }

    pub fn remove_member(member: &Member, cx: &mut App) {
        let texts = Removal {
            title: if member.invited {
                format!("Invitation for {} withdrawn", member.email)
            } else {
                format!("{} removed", member.name)
            },
            description: None,
            failure: format!("{} was not removed", member.name),
        };
        let ids = vec![member.id.clone()];
        Self::change(cx, |store, cx| {
            store.remove_with_undo(
                ids,
                texts,
                cx,
                |server, ids| ids.iter().try_for_each(|id| server.delete_member(id)),
                |server| &mut server.db.members,
            );
        });
    }
}
