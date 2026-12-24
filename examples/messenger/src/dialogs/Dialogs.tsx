import {
  AnimatedStickerToggle,
  Button,
  Checkbox,
  Combobox,
  Dialog,
  EmojiPicker,
  FormatBytes,
  IconButton,
  DescriptionList,
  Fieldset,
  Kbd,
  Link,
  Listbox,
  SearchField,
  SegmentedControl,
  Stack,
  Switch,
  TextField,
  useConfirm,
  useTheme,
  useToast,
  type DialogProps,
} from "@cofob/design-system-react";
import { packs } from "@cofob/design-system-stickers";
import { Plus, Trash2, X } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { ChatAvatar, PersonAvatar } from "../chats/ChatAvatar";
import { StickerPicture } from "../conversation/StickerPicture";
import { emojiGroups } from "../data/emoji";
import { contacts, ME, people } from "../data/people";
import { findSticker } from "../data/stickers";
import { countMessages } from "../format";
import { PersonDetails } from "../info/InfoPanel";
import {
  addFolder,
  addMembers,
  createGroup,
  createId,
  forwardMessages,
  openPerson,
  removeFolder,
  sendMessage,
  toggleReaction,
  updateSettings,
} from "../store/actions";
import { densities, setDensity, useDensity, type DensityName } from "../store/density";
import { clearFiles, measureFiles } from "../store/files";
import { openChat } from "../store/route";
import { canWrite, sortChats } from "../store/selectors";
import { startEvents } from "../store/simulation";
import { getSavedSize, getState, resetState, useApp } from "../store/store";
import { closeDialog, useDialog } from "../store/ui";

function Frame({ children, ...props }: DialogProps & { children: ReactNode }) {
  return (
    <Dialog open size="sm" {...props} onOpenChange={(open) => open || closeDialog()}>
      {children}
    </Dialog>
  );
}

const contactOptions = (without: readonly string[] = []) =>
  contacts.filter(({ id }) => !without.includes(id)).map(({ id, name }) => ({ value: id, label: name }));

function PersonDialog({ title, onSelect }: { title: string; onSelect: (id: string) => void }) {
  return (
    <Frame title={title}>
      <Listbox
        label="People"
        value={[]}
        items={contacts.map(({ id, name, username }) => ({
          id,
          label: name,
          description: `@${username}`,
          leading: <PersonAvatar id={id} />,
        }))}
        onClick={(event) => {
          const id = (event.target as Element).closest<HTMLElement>("[data-value]")?.dataset.value;
          if (id) onSelect(id);
        }}
        onOpen={onSelect}
      />
    </Frame>
  );
}

function ForwardDialog({ chat, ids }: { chat: string; ids: readonly string[] }) {
  const { toast } = useToast();
  const [query, setQuery] = useState("");
  const state = getState();
  const chats = sortChats(state).filter(
    (item) => canWrite(item) && item.title.toLowerCase().includes(query.toLowerCase()),
  );
  const select = (to: string) => {
    closeDialog();
    forwardMessages(chat, ids, to);
    if (to === "saved") toast({ title: "Saved", tone: "success" });
    else openChat(to);
  };
  return (
    <Frame title={`Forward ${countMessages(ids.length)}`}>
      <Stack gap="sm">
        <SearchField aria-label="Search chats" placeholder="Search" value={query} onValueChange={setQuery} />
        <Listbox
          label="Chats"
          value={[]}
          items={chats.map((item) => ({
            id: item.id,
            label: item.title,
            leading: <ChatAvatar chat={item} size="sm" />,
          }))}
          onClick={(event) => {
            const id = (event.target as Element).closest<HTMLElement>("[data-value]")?.dataset.value;
            if (id) select(id);
          }}
          onOpen={select}
        />
      </Stack>
    </Frame>
  );
}

function GroupDialog() {
  const [name, setName] = useState("");
  const [members, setMembers] = useState<readonly string[]>([]);
  return (
    <Frame
      title="New group"
      footer={
        <Button type="submit" form="group" variant="primary">
          Create
        </Button>
      }
    >
      <form
        id="group"
        onSubmit={(event) => {
          event.preventDefault();
          closeDialog();
          createGroup(name.trim(), members);
        }}
      >
        <Stack gap="md">
          <TextField
            label="Name"
            required
            pattern=".*\S.*"
            maxLength={60}
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
          <Combobox
            label="Members"
            multiple
            required
            options={contactOptions()}
            value={members}
            onValueChange={setMembers}
          />
        </Stack>
      </form>
    </Frame>
  );
}

function MembersDialog({ chat }: { chat: string }) {
  const [members, setMembers] = useState<readonly string[]>([]);
  const known = getState().chats[chat]?.members.map(({ id }) => id);
  return (
    <Frame
      title="Add members"
      footer={
        <Button
          variant="primary"
          disabled={members.length === 0}
          onClick={() => {
            closeDialog();
            addMembers(chat, members);
          }}
        >
          Add
        </Button>
      }
    >
      <Combobox
        label="Members"
        multiple
        options={contactOptions(known)}
        value={members}
        onValueChange={setMembers}
      />
    </Frame>
  );
}

function PollDialog({ chat }: { chat: string }) {
  const [question, setQuestion] = useState("");
  const [options, setOptions] = useState(() => [createId(), createId()].map((id) => ({ id, label: "" })));
  const [multiple, setMultiple] = useState(false);
  return (
    <Frame
      title="New poll"
      footer={
        <Button type="submit" form="poll" variant="primary">
          Send
        </Button>
      }
    >
      <form
        id="poll"
        onSubmit={(event) => {
          event.preventDefault();
          closeDialog();
          sendMessage(chat, {
            poll: {
              question: question.trim(),
              options: options.map(({ id, label }) => ({ id, label: label.trim(), votes: 0 })),
              multiple,
              closed: false,
              vote: [],
            },
          });
        }}
      >
        <Stack gap="md">
          <TextField
            label="Question"
            required
            pattern=".*\S.*"
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
          />
          {options.map(({ id, label }, index) => (
            <TextField
              key={id}
              label={`Option ${index + 1}`}
              required
              pattern=".*\S.*"
              value={label}
              trailing={
                options.length > 2 && (
                  <IconButton
                    icon={X}
                    label={`Remove option ${index + 1}`}
                    size="sm"
                    variant="ghost"
                    onClick={() => setOptions(options.filter((option) => option.id !== id))}
                  />
                )
              }
              onChange={(event) =>
                setOptions(
                  options.map((option) => (option.id === id ? { id, label: event.target.value } : option)),
                )
              }
            />
          ))}
          {options.length < 8 && (
            <Button
              size="sm"
              variant="secondary"
              onClick={() => setOptions([...options, { id: createId(), label: "" }])}
            >
              Add option
            </Button>
          )}
          <Checkbox
            label="Several answers"
            checked={multiple}
            onChange={(event) => setMultiple(event.target.checked)}
          />
        </Stack>
      </form>
    </Frame>
  );
}

function PlaceDialog({ chat }: { chat: string }) {
  return (
    <Frame
      title="Send a place"
      footer={
        <Button type="submit" form="place" variant="primary">
          Send
        </Button>
      }
    >
      <form
        id="place"
        onSubmit={(event) => {
          event.preventDefault();
          const data = new FormData(event.currentTarget);
          closeDialog();
          sendMessage(chat, {
            place: { name: String(data.get("name")), address: String(data.get("address")) },
          });
        }}
      >
        <Stack gap="md">
          <TextField label="Name" name="name" required pattern=".*\S.*" />
          <TextField label="Address" name="address" required pattern=".*\S.*" />
        </Stack>
      </form>
    </Frame>
  );
}

function ProfileDialog({ person }: { person: string }) {
  return (
    <Frame
      title={people[person]?.name ?? ""}
      footer={
        <Button
          variant="primary"
          onClick={() => {
            closeDialog();
            openPerson(person);
          }}
        >
          {person === ME ? "Saved messages" : "Write a message"}
        </Button>
      }
    >
      <PersonDetails id={person} />
    </Frame>
  );
}

function StickerDialog({ id }: { id: string }) {
  const pack = packs.find(({ slug }) => id.startsWith(slug));
  return (
    <Frame title={findSticker(id)?.label ?? "Sticker"}>
      <Stack gap="md" align="center">
        <StickerPicture id={id} />
        {pack && (
          <Link href={pack.sourceUrl} external>
            Source of the sticker
          </Link>
        )}
      </Stack>
    </Frame>
  );
}

const shortcuts = [
  ["mod+k", "Search"],
  ["alt+arrowdown", "Next chat"],
  ["alt+arrowup", "Previous chat"],
  ["arrowup", "Edit your last message, if the field is empty"],
  ["escape", "Cancel a reply, a change, or a selection"],
] as const;

function SettingsDialog() {
  const { preference, setPreference } = useTheme();
  const { toast } = useToast();
  const confirm = useConfirm();
  const density = useDensity();
  const settings = useApp((state) => state.settings);
  const folders = useApp((state) => state.folders);
  const saved = useApp((state) => state.saved);
  const [folder, setFolder] = useState("");
  const [fileSize, setFileSize] = useState(0);
  useEffect(() => {
    void measureFiles().then(setFileSize);
  }, []);
  const setNotify = async (notify: boolean) => {
    const allowed =
      !notify ||
      (typeof Notification === "function" && (await Notification.requestPermission()) === "granted");
    updateSettings({ notify: notify && allowed });
    if (!allowed) toast({ title: "The browser does not permit notifications", tone: "warning" });
  };
  const reset = async () => {
    const confirmed = await confirm({
      title: "Delete all changes?",
      description: "The chats start again with the first data.",
      confirmLabel: "Delete",
      tone: "danger",
    });
    if (!confirmed) return;
    closeDialog();
    await clearFiles();
    resetState();
    startEvents();
  };
  return (
    <Frame title="Settings" size="md">
      <Stack gap="lg">
        <SegmentedControl
          label="Theme"
          size="sm"
          fullWidth
          options={[
            { value: "light", label: "Light" },
            { value: "dark", label: "Dark" },
            { value: "system", label: "System" },
          ]}
          value={preference}
          onValueChange={(value) => setPreference(value as typeof preference)}
        />
        <SegmentedControl
          label="Density"
          size="sm"
          fullWidth
          options={densities.map((value) => ({ value, label: value[0]!.toUpperCase() + value.slice(1) }))}
          value={density}
          onValueChange={(value) => setDensity(value as DensityName)}
        />
        <Stack gap="sm">
          <Switch
            label="Notifications"
            checked={settings.notify}
            onCheckedChange={(value) => void setNotify(value)}
          />
          <AnimatedStickerToggle label="Animated stickers" />
          <Switch
            label="Answers of the other people"
            checked={settings.activity}
            onCheckedChange={(activity) => updateSettings({ activity })}
          />
        </Stack>
        <Fieldset label="Folders">
          <Stack gap="md">
            {folders.length > 0 && (
              <Stack gap="xs">
                {folders.map(({ id, name, chats }) => (
                  <DescriptionList
                    key={id}
                    layout="side-by-side"
                    align="end"
                    items={[
                      {
                        term: name,
                        detail: `${chats.length} chats`,
                        description: (
                          <IconButton
                            icon={Trash2}
                            label={`Delete the folder ${name}`}
                            size="sm"
                            variant="ghost"
                            onClick={() => removeFolder(id)}
                          />
                        ),
                      },
                    ]}
                  />
                ))}
              </Stack>
            )}
            <form
              onSubmit={(event) => {
                event.preventDefault();
                if (!folder.trim()) return;
                addFolder(folder.trim());
                setFolder("");
              }}
            >
              <TextField
                label="New folder"
                maxLength={24}
                value={folder}
                onChange={(event) => setFolder(event.target.value)}
                trailing={
                  <IconButton type="submit" icon={Plus} label="Add folder" size="sm" variant="ghost" />
                }
              />
            </form>
          </Stack>
        </Fieldset>
        <Fieldset label="Shortcuts">
          <DescriptionList
            layout="side-by-side"
            align="end"
            items={shortcuts.map(([keys, label]) => ({ term: label, description: <Kbd shortcut={keys} /> }))}
          />
        </Fieldset>
        <Fieldset label="Storage">
          <Stack gap="sm">
            <DescriptionList
              layout="side-by-side"
              align="end"
              items={[
                {
                  term: "Messages",
                  description: saved ? <FormatBytes value={getSavedSize()} /> : "The browser does not save",
                },
                { term: "Files", description: <FormatBytes value={fileSize} /> },
              ]}
            />
            <Button variant="danger" size="sm" onClick={() => void reset()}>
              Delete all changes
            </Button>
          </Stack>
        </Fieldset>
      </Stack>
    </Frame>
  );
}

export function Dialogs() {
  const dialog = useDialog();
  switch (dialog?.name) {
    case "chat":
      return (
        <PersonDialog
          title="New chat"
          onSelect={(id) => {
            closeDialog();
            openPerson(id);
          }}
        />
      );
    case "contact":
      return (
        <PersonDialog
          title="Send a contact"
          onSelect={(contact) => {
            closeDialog();
            sendMessage(dialog.chat, { contact });
          }}
        />
      );
    case "reaction":
      return (
        <Frame title="React">
          <EmojiPicker
            groups={emojiGroups}
            onSelect={({ id }) => {
              closeDialog();
              toggleReaction(dialog.chat, dialog.id, id);
            }}
          />
        </Frame>
      );
    case "forward":
      return <ForwardDialog {...dialog} />;
    case "group":
      return <GroupDialog />;
    case "members":
      return <MembersDialog chat={dialog.chat} />;
    case "poll":
      return <PollDialog chat={dialog.chat} />;
    case "place":
      return <PlaceDialog chat={dialog.chat} />;
    case "profile":
      return <ProfileDialog person={dialog.person} />;
    case "sticker":
      return <StickerDialog id={dialog.id} />;
    case "settings":
      return <SettingsDialog />;
    default:
      return null;
  }
}
