import { toast } from "@cofob/design-system-react";
import { api } from "../api";
import type { Invitation, Member } from "../types";
import { change, putItems, removeWithUndo } from "./store";

export function updateMember(member: Member, changes: Partial<Member>) {
  return change("members", {
    ids: [member.id],
    update: (current) => ({ ...current, ...changes }),
    request: () => api.updateMember(member.id, changes),
    failure: `${member.name} did not change`,
  });
}

export async function inviteMembers(invitation: Invitation) {
  const invited = await api.invite(invitation);
  putItems("members", invited);
  toast({
    title: invited.length === 1 ? "1 invitation sent" : `${invited.length} invitations sent`,
    tone: "success",
  });
}

export function removeMember(member: Member) {
  return removeWithUndo("members", {
    ids: [member.id],
    title: member.invited ? `Invitation for ${member.email} withdrawn` : `${member.name} removed`,
    failure: `${member.name} was not removed`,
    remove: () => api.deleteMember(member.id),
    restore: ([removed]) => api.restoreMember(removed!),
  });
}
