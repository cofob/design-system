import { useToast, type MenuGroup, type MenuItem } from "@cofob/design-system-react";
import {
  CircleCheck,
  Copy,
  Forward,
  Link2,
  Pencil,
  Pin,
  PinOff,
  Reply,
  RotateCw,
  Smile,
  Trash2,
} from "lucide-react";
import { emojiLabel, quickReactions } from "../data/emoji";
import { ME } from "../data/people";
import { countMessages, summarize, toPlainText } from "../format";
import { deleteMessages, retryMessage, togglePin, toggleReaction, updateChat } from "../store/actions";
import { getHref } from "../store/route";
import { canWrite } from "../store/selectors";
import { openDialog } from "../store/ui";
import type { Chat, Message } from "../types";

export const canEdit = (message: Message) =>
  message.author === ME && !message.forwardedFrom && message.text !== undefined;

export function messageMenu(chat: Chat, message: Message): (MenuItem | MenuGroup)[] {
  const mine = message.reactions ?? {};
  const pinned = chat.pinnedMessages.includes(message.id);
  const items: (MenuItem | false)[] = [
    message.status === "failed" && { id: "retry", label: "Send again", icon: <RotateCw /> },
    canWrite(chat) && { id: "reply", label: "Reply", icon: <Reply /> },
    {
      id: "react",
      label: "React",
      icon: <Smile />,
      submenu: [
        ...quickReactions.map((emoji): MenuItem => ({
          id: `react:${emoji}`,
          label: emojiLabel(emoji),
          icon: <span aria-hidden="true">{emoji}</span>,
          type: "checkbox",
          checked: mine[emoji]?.includes(ME) ?? false,
        })),
        { id: "more", label: "More…" },
      ],
    },
    { id: "copy", label: "Copy", icon: <Copy /> },
    { id: "link", label: "Copy link", icon: <Link2 /> },
    canEdit(message) && { id: "edit", label: "Edit", icon: <Pencil /> },
    canWrite(chat) && { id: "pin", label: pinned ? "Unpin" : "Pin", icon: pinned ? <PinOff /> : <Pin /> },
    { id: "forward", label: "Forward", icon: <Forward /> },
    { id: "select", label: "Select", icon: <CircleCheck /> },
  ];
  return [
    ...items.filter((item) => item !== false),
    {
      id: "danger",
      label: "",
      items: [{ id: "delete", label: "Delete", icon: <Trash2 />, destructive: true }],
    },
  ];
}

export function useMessageActions(
  chat: Chat,
  { onEdit, onSelect }: { onEdit: (id: string) => void; onSelect: (id: string) => void },
) {
  const { toast } = useToast();
  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast({ title: "Copied", tone: "success" });
    } catch {
      toast({ title: "The browser does not permit copying", tone: "danger" });
    }
  };
  const actions = {
    copy: (messages: readonly Message[]) =>
      copy(
        messages
          .map((message) => (message.text ? toPlainText(message.text) : summarize(message)))
          .join("\n\n"),
      ),
    remove(ids: readonly string[]) {
      const restore = deleteMessages(chat.id, ids);
      toast({
        title: ids.length === 1 ? "Message deleted" : `${countMessages(ids.length)} deleted`,
        action: { label: "Undo", onClick: restore },
      });
    },
    run(message: Message, action: string) {
      const { id } = message;
      if (action === "reply") updateChat(chat.id, { replyTo: id });
      else if (action.startsWith("react:")) toggleReaction(chat.id, id, action.slice(6));
      else if (action === "more") openDialog({ name: "reaction", chat: chat.id, id });
      else if (action === "copy") void actions.copy([message]);
      else if (action === "link") void copy(new URL(getHref(chat.id, id), location.href).href);
      else if (action === "edit") onEdit(id);
      else if (action === "pin") togglePin(chat.id, id);
      else if (action === "forward") openDialog({ name: "forward", chat: chat.id, ids: [id] });
      else if (action === "select") onSelect(id);
      else if (action === "retry") retryMessage(chat.id, id);
      else if (action === "delete") actions.remove([id]);
    },
  };
  return actions;
}
