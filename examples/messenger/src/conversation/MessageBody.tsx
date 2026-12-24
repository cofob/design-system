import { Markdown } from "@cofob/design-system-markdown/react";
import {
  AttachmentList,
  AudioPlayer,
  Avatar,
  Lightbox,
  LinkPreview,
  List,
  MediaGrid,
  MessageQuote,
  Poll,
  Reactions,
  ResponsiveImage,
  Text,
  VideoPlayer,
} from "@cofob/design-system-react";
import { MapPin } from "lucide-react";
import { memo } from "react";
import { emojiLabel } from "../data/emoji";
import { findUsername, firstName, ME, people } from "../data/people";
import { findSticker } from "../data/stickers";
import { authorName, summarize } from "../format";
import { toggleReaction, vote } from "../store/actions";
import { useUrls, useVoiceUrl } from "../store/files";
import { getHref } from "../store/route";
import { useApp } from "../store/store";
import { openDialog } from "../store/ui";
import type { Chat, FileItem, Message, Photo, PollContent, Voice } from "../types";
import { StickerPicture } from "./StickerPicture";

const features = { tables: false, footnotes: false, images: false };
/** Makes links from names such as @ada. Code stays as it is. */
const linkNames = (text: string) =>
  text.replace(
    /(```[\s\S]*?```|`[^`]*`)|(?<=^|[\s(])@(\w+)/gu,
    (match, code: string | undefined, name: string) =>
      code === undefined && findUsername(name) ? `[@${name}](${getHref(findUsername(name)!.id)})` : match,
  );

function MessageText({ text }: { text: string }) {
  // Most messages have no marks, and the parser is not necessary for them.
  if (!/[*_~`#>[\]|<\\@]|https?:|www\.|^\s*(?:[-+]|\d+[.)])\s|\n\n/mu.test(text)) return <p>{text}</p>;
  return <Markdown source={linkNames(text)} size="full" breaks features={features} externalLinks="new-tab" />;
}

function Photos({ photos }: { photos: readonly Photo[] }) {
  const urls = useUrls(photos.map(({ src }) => src));
  const links = photos.map(({ alt, width, height }, index) =>
    urls[index] ? (
      <a key={index} href={urls[index]}>
        {photos.length === 1 ? (
          <ResponsiveImage image={{ src: urls[index], alt, width, height }} loading="lazy" />
        ) : (
          <img src={urls[index]} alt={alt} width={width} height={height} loading="lazy" />
        )}
      </a>
    ) : null,
  );
  return (
    <Lightbox>
      {photos.length === 1 ? (
        links
      ) : (
        <MediaGrid variant="tiles">
          {links.map((link, index) => (
            <li key={index}>{link}</li>
          ))}
        </MediaGrid>
      )}
    </Lightbox>
  );
}

function VoicePlayer({ voice }: { voice: Voice }) {
  const url = useVoiceUrl(voice);
  return <AudioPlayer src={url} waveform={voice.waveform} durationHint={voice.duration} />;
}

function Video({ video }: { video: NonNullable<Message["video"]> }) {
  const [url = ""] = useUrls([video.src]);
  return <VideoPlayer src={url} label={video.label} aspectRatio="16 / 9" durationHint={video.duration} />;
}

function Files({ files }: { files: readonly FileItem[] }) {
  const urls = useUrls(files.flatMap(({ src }) => src ?? []));
  let index = 0;
  return (
    <AttachmentList
      items={files.map(({ id, name, size, src }) => ({
        id,
        name,
        size,
        href: src ? urls[index++] || undefined : undefined,
      }))}
    />
  );
}

function MessagePoll({ chat, id, poll }: { chat: string; id: string; poll: PollContent }) {
  return (
    <Poll
      question={poll.question}
      options={poll.options}
      multiple={poll.multiple}
      closed={poll.closed}
      value={poll.vote}
      onValueChange={(value) => vote(chat, id, poll, value)}
    />
  );
}

function Quote({ chat, id }: { chat: Chat; id: string }) {
  const original = useApp(({ messages }) => messages[chat.id])?.find((message) => message.id === id);
  if (!original) return <MessageQuote author="Deleted message" />;
  return (
    <MessageQuote author={authorName(chat, original)} href={getHref(chat.id, id)}>
      {summarize(original)}
    </MessageQuote>
  );
}

/** One to three emoji without text are large. */
export const isLargeEmoji = (message: Message) =>
  /^(?:\p{RGI_Emoji}\s*){1,3}$/v.test(message.text ?? "") && !message.replyTo && !message.forwardedFrom;

export const MessageBody = memo(function MessageBody({ chat, message }: { chat: Chat; message: Message }) {
  const { text, photos, video, files, voice, sticker, poll, link, contact, place, reactions } = message;
  const person = contact ? people[contact] : undefined;
  return (
    <>
      {message.forwardedFrom && (
        <Text size="sm" tone="muted">
          Forwarded from {message.forwardedFrom}
        </Text>
      )}
      {message.replyTo && <Quote chat={chat} id={message.replyTo} />}
      {photos && <Photos photos={photos} />}
      {video && <Video video={video} />}
      {voice && <VoicePlayer voice={voice} />}
      {files && <Files files={files} />}
      {sticker && (
        <button
          type="button"
          className="message__sticker"
          aria-label={`${findSticker(sticker)?.label ?? ""} sticker, show source`}
          onClick={() => openDialog({ name: "sticker", id: sticker })}
        >
          <StickerPicture id={sticker} />
        </button>
      )}
      {text &&
        (isLargeEmoji(message) ? (
          <span className="message__emoji" role="img" aria-label={text}>
            {text}
          </span>
        ) : (
          <MessageText text={text} />
        ))}
      {poll && <MessagePoll chat={chat.id} id={message.id} poll={poll} />}
      {link && <SharedLink link={link} />}
      {person && (
        <List
          items={[
            {
              id: person.id,
              title: person.name,
              description: person.phone,
              leading: <Avatar name={person.name} alt="" size="sm" />,
              href: getHref(person.id),
            },
          ]}
        />
      )}
      {place && (
        <List
          items={[
            {
              id: "place",
              title: place.name,
              description: place.address,
              leading: <MapPin className="cf-icon" />,
            },
          ]}
        />
      )}
      {reactions && Object.keys(reactions).length > 0 && (
        <Reactions
          items={Object.entries(reactions).map(([id, names]) => ({
            id,
            label: emojiLabel(id),
            icon: id,
            count: names.length,
            selected: names.includes(ME),
            title: names.map(firstName).join(", "),
          }))}
          onToggle={(id) => toggleReaction(chat.id, message.id, id)}
        />
      )}
    </>
  );
});

export function SharedLink({ link }: { link: NonNullable<Message["link"]> }) {
  const [image = ""] = useUrls(link.image ? [link.image] : []);
  return (
    <LinkPreview
      href={link.href}
      title={link.title}
      description={link.description}
      site={link.site}
      image={image ? { src: image, alt: "" } : undefined}
      external
    />
  );
}
