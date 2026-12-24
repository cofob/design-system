import {
  AttachmentList,
  Badge,
  DescriptionList,
  Heading,
  IconButton,
  Inline,
  Lightbox,
  List,
  MediaGrid,
  Panel,
  Stack,
  Switch,
  Tabs,
  Text,
  type ListItem,
} from "@cofob/design-system-react";
import { UserMinus, UserPlus, X } from "lucide-react";
import { useMemo } from "react";
import { ChatAvatar, PersonAvatar } from "../chats/ChatAvatar";
import { ME, people } from "../data/people";
import { SharedLink } from "../conversation/MessageBody";
import { removeMember, updateChat } from "../store/actions";
import { useUrls } from "../store/files";
import { getHref } from "../store/route";
import { describeChat } from "../store/selectors";
import { useApp } from "../store/store";
import { openDialog } from "../store/ui";
import type { Chat, FileItem, Message, Photo } from "../types";

const none: readonly Message[] = [];

function Media({ photos }: { photos: readonly Photo[] }) {
  const urls = useUrls(photos.map(({ src }) => src));
  return (
    <Lightbox>
      <MediaGrid variant="tiles">
        {photos.map(({ alt, width, height }, index) =>
          urls[index] ? (
            <li key={index}>
              <a href={urls[index]}>
                <img src={urls[index]} alt={alt} width={width} height={height} loading="lazy" />
              </a>
            </li>
          ) : null,
        )}
      </MediaGrid>
    </Lightbox>
  );
}

function Files({ files }: { files: readonly FileItem[] }) {
  const urls = useUrls(files.map(({ src }) => src ?? ""));
  return (
    <AttachmentList
      items={files.map(({ id, name, size, src }, index) => ({
        id,
        name,
        size,
        href: src ? urls[index] || undefined : undefined,
      }))}
    />
  );
}

/** Photos, files, and links of the chat. Only kinds that exist have a tab. */
function Shared({ messages }: { messages: readonly Message[] }) {
  const { photos, files, links } = useMemo(() => {
    const newest = messages.toReversed();
    return {
      photos: newest.flatMap((message) => message.photos ?? []),
      files: newest.flatMap((message) => message.files ?? []),
      links: newest.flatMap((message) => message.link ?? []),
    };
  }, [messages]);
  const items = [
    ...(photos.length > 0 ? [{ id: "photos", label: "Photos", content: <Media photos={photos} /> }] : []),
    ...(files.length > 0 ? [{ id: "files", label: "Files", content: <Files files={files} /> }] : []),
    ...(links.length > 0
      ? [
          {
            id: "links",
            label: "Links",
            content: (
              <Stack gap="sm">
                {links.map((link, index) => (
                  <SharedLink key={index} link={link} />
                ))}
              </Stack>
            ),
          },
        ]
      : []),
  ];
  if (items.length > 1) return <Tabs label="Shared" items={items} />;
  return items.map(({ id, label, content }) => (
    <Stack key={id} gap="sm">
      <Heading level={3} size="sm">
        {label}
      </Heading>
      {content}
    </Stack>
  ));
}

const roles = { owner: "Owner", admin: "Admin", member: null };

function Members({ chat }: { chat: Chat }) {
  const items: ListItem[] = [
    { id: ME, title: "You", leading: <PersonAvatar id={ME} /> },
    ...chat.members.map(({ id, role }) => ({
      id,
      title: people[id]?.name ?? "",
      leading: <PersonAvatar id={id} />,
      href: getHref(id),
      trailing: (
        <>
          {roles[role] && <Badge size="sm">{roles[role]}</Badge>}
          {role === "member" && (
            <IconButton
              icon={UserMinus}
              label={`Remove ${people[id]?.name}`}
              size="sm"
              variant="ghost"
              onClick={() => removeMember(chat.id, id)}
            />
          )}
        </>
      ),
    })),
  ];
  return (
    <Stack gap="xs">
      <Inline justify="between">
        <Heading level={3} size="sm">
          {items.length} members
        </Heading>
        <IconButton
          icon={UserPlus}
          label="Add members"
          size="sm"
          variant="ghost"
          onClick={() => openDialog({ name: "members", chat: chat.id })}
        />
      </Inline>
      <List items={items} />
    </Stack>
  );
}

export function PersonDetails({ id }: { id: string }) {
  const person = people[id];
  if (!person) return null;
  return (
    <DescriptionList
      items={[
        { term: "Phone", description: person.phone },
        { term: "Username", description: `@${person.username}` },
        ...(person.about ? [{ term: "About", description: person.about }] : []),
      ]}
    />
  );
}

/** `onClose` shows it as a column. Without it, the drawer has the title and the button. */
export function InfoPanel({ chat, onClose }: { chat: Chat; onClose?: () => void }) {
  const messages = useApp((state) => state.messages[chat.id]) ?? none;
  const personId = chat.kind === "person" ? chat.members[0]?.id : undefined;
  const content = (
    <Stack gap="md">
      <Stack gap="xs" align="center">
        <ChatAvatar chat={chat} size="lg" />
        <Heading level={3} size="md">
          {chat.title}
        </Heading>
        <Text size="sm" tone="muted">
          {describeChat(chat)}
        </Text>
      </Stack>
      {chat.about && <DescriptionList items={[{ term: "About", description: chat.about }]} />}
      {personId && <PersonDetails id={personId} />}
      {chat.kind !== "saved" && (
        <Switch
          label="Notifications"
          checked={!chat.muted}
          onCheckedChange={(checked) => updateChat(chat.id, { muted: !checked })}
        />
      )}
      {chat.kind === "group" && <Members chat={chat} />}
      <Shared messages={messages} />
    </Stack>
  );
  if (!onClose) return content;
  return (
    <Panel
      title="Information"
      actions={<IconButton icon={X} label="Close information" size="sm" variant="ghost" onClick={onClose} />}
    >
      {content}
    </Panel>
  );
}
