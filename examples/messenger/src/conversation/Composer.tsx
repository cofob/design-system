import { toggleTextMark } from "@cofob/design-system-css";
import {
  AttachmentList,
  DropdownMenu,
  IconButton,
  MessageComposer,
  MessageQuote,
  useToast,
  VoiceRecorder,
  type MessageSuggestions,
} from "@cofob/design-system-react";
import {
  ChartNoAxesColumn,
  Contact,
  File as FileIcon,
  Image,
  MapPin,
  Mic,
  Paperclip,
  Type,
} from "lucide-react";
import { useEffect, useEffectEvent, useMemo, useRef, useState } from "react";
import { emojis } from "../data/emoji";
import { ME, people } from "../data/people";
import { authorName, summarize } from "../format";
import { editMessage, sendMessage, updateChat } from "../store/actions";
import { saveFile } from "../store/files";
import { openDialog } from "../store/ui";
import type { Chat, Message } from "../types";
import { EmojiPopover } from "./EmojiPopover";
import { canEdit } from "./message-menu";
import { createUploads, removeUpload, toContent, type Upload } from "./uploads";

const marks: Record<string, string> = { bold: "**", italic: "*", strike: "~~", code: "`" };

function pickFiles(accept: string, onFiles: (files: File[]) => void): void {
  const input = document.createElement("input");
  input.type = "file";
  input.multiple = true;
  input.accept = accept;
  input.onchange = () => onFiles([...(input.files ?? [])]);
  input.click();
}

export interface ComposerProps {
  chat: Chat;
  messages: readonly Message[];
  /** Message that the user changes. */
  editing: Message | undefined;
  onEdit: (id: string | null) => void;
}

/** Mount it with the chat as the key. */
export function Composer({ chat, messages, editing, onEdit }: ComposerProps) {
  const { toast } = useToast();
  const input = useRef<HTMLTextAreaElement>(null);
  const [text, setText] = useState(chat.draft);
  const [uploads, setUploads] = useState<readonly Upload[]>([]);
  const [recording, setRecording] = useState(false);
  const reply = chat.replyTo ? messages.find(({ id }) => id === chat.replyTo) : undefined;

  const saveDraft = useEffectEvent((draft: string) => {
    if (draft !== chat.draft) updateChat(chat.id, { draft });
  });
  // The text of a change is not a draft. The draft waits here.
  const [kept, setKept] = useState("");
  const draft = editing ? kept : text;
  const lastDraft = useRef(draft);
  useEffect(() => {
    lastDraft.current = draft;
    const timer = setTimeout(() => saveDraft(draft), 400);
    return () => clearTimeout(timer);
  }, [draft]);
  useEffect(() => () => saveDraft(lastDraft.current), []);

  const editedId = editing?.id;
  const [lastEdited, setLastEdited] = useState(editedId);
  if (lastEdited !== editedId) {
    setLastEdited(editedId);
    if (lastEdited === undefined) setKept(text);
    setText(editing?.text ?? kept);
  }
  const target = editedId ?? chat.replyTo;
  const [firstTarget] = useState(target);
  useEffect(() => {
    if (target && target !== firstTarget) input.current?.focus();
  }, [target, firstTarget]);

  const addFiles = (files: readonly File[]) => {
    const { uploads: added, tooLarge } = createUploads(files);
    setUploads((current) => [...current, ...added]);
    if (tooLarge > 0) toast({ title: "The limit for a file is 25 MB", tone: "warning" });
  };
  const insert = (value: string) => {
    const field = input.current;
    if (!field) return;
    field.setRangeText(value, field.selectionStart, field.selectionEnd, "end");
    field.dispatchEvent(new Event("input", { bubbles: true }));
  };

  const suggestions = useMemo<MessageSuggestions[]>(
    () => [
      {
        sign: "@",
        label: "People",
        search: (query) =>
          chat.members
            .map(({ id }) => people[id]!)
            .filter(({ name, username }) => `${name} ${username}`.toLowerCase().includes(query.toLowerCase()))
            .map(({ id, name, username }) => ({
              id,
              label: name,
              description: `@${username}`,
              text: `@${username}`,
            })),
      },
      {
        sign: ":",
        label: "Emoji",
        search: (query) =>
          query.length < 2
            ? []
            : emojis
                .filter(({ label, keywords }) =>
                  `${label} ${keywords}`.toLowerCase().includes(query.toLowerCase()),
                )
                .slice(0, 6)
                .map(({ id, label }) => ({ id, label, text: id, leading: id })),
      },
    ],
    [chat.members],
  );

  if (recording)
    return (
      <VoiceRecorder
        onCancel={() => setRecording(false)}
        onSend={({ blob, duration, waveform }) => {
          setRecording(false);
          sendMessage(chat.id, { voice: { src: saveFile(blob), duration, waveform } });
        }}
      />
    );

  return (
    <MessageComposer
      value={text}
      onValueChange={setText}
      inputRef={input}
      sendLabel={editing ? "Save" : "Send"}
      formatting
      suggestions={suggestions}
      allowEmpty={uploads.length > 0}
      onFiles={editing ? undefined : addFiles}
      header={
        editing || reply || uploads.length > 0 ? (
          <>
            {editing ? (
              <MessageQuote author="Edit message" removeLabel="Cancel editing" onRemove={() => onEdit(null)}>
                {summarize(editing)}
              </MessageQuote>
            ) : (
              reply && (
                <MessageQuote
                  author={authorName(chat, reply)}
                  removeLabel="Cancel reply"
                  onRemove={() => updateChat(chat.id, { replyTo: undefined })}
                >
                  {summarize(reply)}
                </MessageQuote>
              )
            )}
            {uploads.length > 0 && (
              <AttachmentList
                items={uploads.map(({ id, file, thumbnail }) => ({
                  id,
                  name: file.name,
                  size: file.size,
                  thumbnail,
                }))}
                onRemove={(id) => {
                  const upload = uploads.find((item) => item.id === id);
                  if (upload) removeUpload(upload);
                  setUploads(uploads.filter((item) => item.id !== id));
                }}
              />
            )}
          </>
        ) : undefined
      }
      actions={
        <>
          {!editing && (
            <DropdownMenu
              placement="top"
              trigger={<IconButton icon={Paperclip} label="Attach" variant="ghost" />}
              items={[
                { id: "photo", label: "Photo or video", icon: <Image /> },
                { id: "file", label: "File", icon: <FileIcon /> },
                ...(chat.kind === "group"
                  ? [{ id: "poll", label: "Poll", icon: <ChartNoAxesColumn /> }]
                  : []),
                { id: "place", label: "Place", icon: <MapPin /> },
                { id: "contact", label: "Contact", icon: <Contact /> },
                {
                  id: "format",
                  label: "Format text",
                  icon: <Type />,
                  submenu: [
                    { id: "bold", label: "Bold", shortcut: "mod+b" },
                    { id: "italic", label: "Italic", shortcut: "mod+i" },
                    { id: "strike", label: "Strikethrough", shortcut: "mod+shift+x" },
                    { id: "code", label: "Code", shortcut: "mod+shift+m" },
                  ],
                },
              ]}
              onSelect={({ id }) => {
                if (id === "photo") pickFiles("image/*,video/*", addFiles);
                else if (id === "file") pickFiles("", addFiles);
                else if (marks[id] && input.current) {
                  input.current.focus();
                  toggleTextMark(input.current, marks[id]);
                } else openDialog({ name: id as "poll" | "place" | "contact", chat: chat.id });
              }}
            />
          )}
          <EmojiPopover onEmoji={insert} onSticker={(sticker) => sendMessage(chat.id, { sticker })} />
          {!text.trim() && uploads.length === 0 && (
            <IconButton icon={Mic} label="Voice message" variant="ghost" onClick={() => setRecording(true)} />
          )}
        </>
      }
      inputProps={{
        onKeyDown: (event) => {
          if (event.key === "ArrowUp" && !text && uploads.length === 0) {
            const last = messages.findLast(({ author }) => author === ME);
            if (!last || !canEdit(last)) return;
            event.preventDefault();
            onEdit(last.id);
          } else if (event.key === "Escape" && !event.defaultPrevented && (editing || reply)) {
            event.preventDefault();
            if (editing) onEdit(null);
            else updateChat(chat.id, { replyTo: undefined });
          }
        },
      }}
      onSend={(message) => {
        if (editing) {
          editMessage(chat.id, editing.id, message);
          onEdit(null);
          // The composer has the draft again.
          return false;
        }
        const text = message ? { text: message } : {};
        if (uploads.length === 0) return sendMessage(chat.id, text);
        return toContent(uploads).then((content) => {
          uploads.forEach(removeUpload);
          setUploads([]);
          sendMessage(chat.id, { ...content, ...text });
        });
      }}
    />
  );
}
