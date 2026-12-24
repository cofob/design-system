import { useToast, type MenuGroup, type MenuItem } from "@cofob/design-system-react";
import { Archive, Bell, BellOff, FolderClosed, Mail, MailOpen, Pin, PinOff, Trash2 } from "lucide-react";
import { deleteChat, markRead, toggleFolder, updateChat } from "../store/actions";
import { isUnread } from "../store/selectors";
import { getState } from "../store/store";
import type { Chat, State } from "../types";

/** The menu of a chat in the list and in the bar of the conversation. */
export function chatMenu(state: State, chat: Chat): (MenuItem | MenuGroup)[] {
  return [
    { id: "pin", label: chat.pinned ? "Unpin" : "Pin", icon: chat.pinned ? <PinOff /> : <Pin /> },
    isUnread(state, chat)
      ? { id: "read", label: "Mark as read", icon: <MailOpen /> }
      : { id: "unread", label: "Mark as unread", icon: <Mail /> },
    { id: "mute", label: chat.muted ? "Unmute" : "Mute", icon: chat.muted ? <Bell /> : <BellOff /> },
    { id: "archive", label: chat.archived ? "Move out of archive" : "Archive", icon: <Archive /> },
    {
      id: "folders",
      label: "Folders",
      icon: <FolderClosed />,
      disabled: state.folders.length === 0,
      submenu: state.folders.map((folder) => ({
        id: `folder:${folder.id}`,
        label: folder.name,
        type: "checkbox",
        checked: folder.chats.includes(chat.id),
        keepOpen: true,
      })),
    },
    ...(chat.kind === "saved"
      ? []
      : [
          {
            id: "danger",
            label: "",
            items: [{ id: "delete", label: "Delete", icon: <Trash2 />, destructive: true }],
          },
        ]),
  ];
}

export function useChatMenuAction(): (chat: Chat, action: string) => void {
  const { toast } = useToast();
  return (chat, action) => {
    if (action === "pin") updateChat(chat.id, { pinned: !chat.pinned });
    else if (action === "read") markRead(chat.id);
    else if (action === "unread") updateChat(chat.id, { markedUnread: true });
    else if (action === "mute") updateChat(chat.id, { muted: !chat.muted });
    else if (action === "archive") {
      const { archived, pinned } = chat;
      updateChat(chat.id, { archived: !archived, pinned: false });
      toast({
        title: archived ? "Moved out of archive" : "Archived",
        action: { label: "Undo", onClick: () => updateChat(chat.id, { archived, pinned }) },
      });
    } else if (action === "delete") {
      const restore = deleteChat(chat.id);
      toast({ title: `${chat.title} deleted`, action: { label: "Undo", onClick: restore } });
    } else if (action.startsWith("folder:")) toggleFolder(action.slice(7), chat.id);
  };
}

export const findChat = (id: string | undefined) => getState().chats[id ?? ""];
