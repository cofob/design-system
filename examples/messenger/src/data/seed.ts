import type { Chat, Content, Folder, Message, Messages } from "../types";
import { createLongChat } from "./long-chat";
import { ME, personName } from "./people";
import { photos } from "./photos";
import { createVoice } from "./voice";

type Extra = Content & Pick<Message, "replyTo" | "forwardedFrom" | "edited" | "event" | "reactions">;
/** Minutes before now, or a day before today and a time. */
type When = number | readonly [days: number, time: string];
type Line = readonly [id: string, author: string, when: When, content: string | Extra];

const conversations: Record<string, readonly Line[]> = {
  ridge: [
    ["r1", "ada", [6, "18:02"], { event: true, text: "Ada created the group" }],
    [
      "r2",
      "ada",
      [6, "18:04"],
      "I want to walk the north ridge this month. It is **14 km** with 700 m up, and we need about six hours.",
    ],
    ["r3", "tomas", [6, "18:20"], "I am in. My boots need new laces."],
    ["r4", ME, [6, "18:31"], { text: "Me too. Which day?", reactions: { "👍": ["ada", "tomas"] } }],
    [
      "r5",
      "ada",
      [5, "9:15"],
      {
        poll: {
          question: "Which day is good for you?",
          options: [
            { id: "sat", label: "Saturday", votes: 3 },
            { id: "sun", label: "Sunday", votes: 1 },
            { id: "any", label: "Both are good", votes: 1 },
          ],
          multiple: false,
          closed: false,
          vote: [],
        },
      },
    ],
    ["r6", "mei", [5, "9:40"], "Saturday. On Sunday I am at my sister's place."],
    [
      "r7",
      "leo",
      [3, "20:11"],
      {
        text: "The path from last year. The bridge is new.",
        photos: [photos.ridge, photos.forest, photos.autumn, photos.lake],
        reactions: { "😮": ["ada", "mei"], "❤️": ["tomas"] },
      },
    ],
    ["r8", "mei", [3, "20:19"], { replyTo: "r7", text: "The second one looks cold. Is that June?" }],
    ["r9", "leo", [3, "20:21"], "September, at six in the morning."],
    [
      "r10",
      "ada",
      [1, "19:30"],
      {
        text: "Saturday it is. We meet here at **7:45**.",
        place: { name: "Millbrook station", address: "North exit, Station Road 1" },
      },
    ],
    [
      "r11",
      ME,
      [1, "19:42"],
      { text: "I can take two people in my car after that.", reactions: { "🎉": ["mei"] } },
    ],
    ["r12", "tomas", [1, "19:58"], { voice: createVoice(3, 14) }],
    ["r13", ME, [1, "20:03"], { replyTo: "r12", text: "Yes, I have a second pair of poles." }],
    ["r14", "tomas", [1, "20:04"], { sticker: "animated-chris/026" }],
    [
      "r15",
      "ada",
      64,
      {
        text: "What to bring:\n\n- 2 liters of water\n- a rain jacket\n- lunch\n- a lamp, in case we are slow",
      },
    ],
    ["r16", "mei", 41, "Do we need cash for the bus back?"],
    [
      "r17",
      "leo",
      22,
      {
        replyTo: "r16",
        text: "No, cards work. The last bus leaves at 18:20.",
        reactions: { "👍": ["mei", "ada"] },
      },
    ],
    ["r18", "ada", 6, "@robin, can you take Mei and Leo in your car?"],
    ["r19", "leo", 4, "I can also come by train, if that is easier."],
  ],
  ada: [
    ["a1", "ada", [8, "12:10"], "Do you still have the map of the north valley?"],
    ["a2", ME, [8, "12:26"], "Yes, here it is."],
    ["a3", ME, [8, "12:26"], { files: [{ id: "a3f", name: "north-valley.pdf", size: 4_820_113 }] }],
    ["a4", "ada", [8, "12:31"], { text: "Perfect, thank you.", reactions: { "👍": [ME] } }],
    [
      "a5",
      "ada",
      [2, "21:05"],
      {
        text: "I read this before the last trip. It helped with my knees.",
        link: {
          href: "https://example.com/walking-downhill",
          title: "How to walk downhill",
          description: "Short steps, soft knees, and poles that are a little longer than usual.",
          site: "example.com",
          image: "media/snow.webp",
        },
      },
    ],
    ["a6", ME, [2, "21:22"], "Good. I will read it on the train."],
    ["a7", "ada", [1, "20:30"], { voice: createVoice(11, 8) }],
    ["a8", ME, [1, "20:34"], "Around seven. I will write when I am on the bus."],
    ["a9", "ada", 52, { photos: [photos.lake], text: "The lake this morning." }],
    ["a10", ME, 48, { text: "Is the water warm?", replyTo: "a9" }],
    ["a11", "ada", 47, "Twelve degrees. So, no."],
    ["a12", ME, 45, "😅"],
  ],
  frontend: [],
  boat: [
    ["b1", "tomas", [4, "17:02"], "The hull is dry. We can paint on Friday."],
    [
      "b2",
      "leo",
      [4, "17:40"],
      {
        files: [
          { id: "b2a", name: "paint-list.xlsx", size: 18_220 },
          { id: "b2b", name: "invoice-0417.pdf", size: 96_400 },
        ],
        text: "The prices for both colors.",
      },
    ],
    ["b3", ME, [4, "18:05"], "The second one. It is cheaper, and nobody sees the difference."],
    ["b4", "tomas", [4, "18:06"], { text: "Agreed.", reactions: { "👍": ["leo", ME] } }],
    [
      "b5",
      "leo",
      175,
      {
        video: { src: "media/boat.webm", label: "Boat on the bay", duration: 7 },
        text: "It floats.",
        reactions: { "🎉": ["tomas"], "❤️": ["tomas"] },
      },
    ],
    ["b6", "tomas", 168, "And it is dry inside. I looked twice."],
  ],
  mei: [
    ["m1", "mei", [2, "14:12"], "How do I stop the text of this button from breaking into two lines?"],
    [
      "m2",
      ME,
      [2, "14:20"],
      "Give the text its own line rule, and let the row wrap:\n\n```css\n.row {\n  flex-wrap: wrap;\n}\n.row > button {\n  white-space: nowrap;\n}\n```",
    ],
    ["m3", "mei", [2, "14:23"], { sticker: "animated-chris/004" }],
    ["m4", "mei", [2, "14:24"], "I looked for that for an hour. Thank you."],
    ["m5", ME, 133, "Are you in the office tomorrow?"],
    ["m6", "mei", 121, "Yes, until four."],
    ["m7", "mei", 120, "Bring the blue cable, please."],
  ],
  trails: [
    ["t1", "channel", [3, "7:00"], "**North ridge:** dry. The bridge at kilometer 6 is open again."],
    [
      "t2",
      "channel",
      [2, "7:00"],
      {
        photos: [photos.snow],
        text: "**High pass:** snow above 2100 m. Do not go without crampons.",
        reactions: { "👍": ["ada", "leo"], "😮": ["mei"] },
      },
    ],
    ["t3", "channel", [1, "7:00"], "**Lake path:** closed between the pier and the boat house until Friday."],
    ["t4", "channel", 95, "**North ridge:** wind up to 45 km/h on Saturday afternoon. Start early."],
  ],
  saved: [
    ["s1", ME, [20, "10:12"], "Size of the shelf: 84 × 30 × 190 cm"],
    [
      "s2",
      ME,
      [12, "22:40"],
      {
        forwardedFrom: "Nora Quist",
        text: "The bread: 500 g flour, 380 g water, 10 g salt, 3 g yeast. 18 hours in the fridge.",
      },
    ],
    ["s3", ME, [7, "8:15"], { photos: [photos.dunes, photos.night], text: "For the wall in the kitchen" }],
    [
      "s4",
      ME,
      [1, "11:00"],
      "- [x] Call the dentist\n- [ ] Passport photos\n- [ ] Return the ladder to Tomas",
    ],
  ],
  sam: [
    ["o1", "sam", [1, "15:10"], "The new endpoint is on the test server."],
    ["o2", ME, [1, "15:31"], "The first request takes four seconds. Is that expected?"],
    ["o3", "sam", [1, "15:33"], "No. It built the index on each start. Try again now."],
    ["o4", ME, [1, "15:36"], "80 ms. Good."],
  ],
  jonas: [
    ["j1", "jonas", [9, "16:45"], "I am away until Monday. The keys are with Priya."],
    ["j2", ME, 380, "Can I use your desk this week? Mine is next to the drill."],
  ],
  books: [
    ["k1", "nora", [14, "19:00"], "We finished the last chapter. What do we read next?"],
    [
      "k2",
      "nora",
      [14, "19:02"],
      {
        poll: {
          question: "The next book",
          options: [
            { id: "a", label: "The Glass Harbor", votes: 4 },
            { id: "b", label: "A Year of Small Roads", votes: 6 },
            { id: "c", label: "Notes on Salt", votes: 2 },
          ],
          multiple: true,
          closed: true,
          vote: ["b"],
        },
      },
    ],
    ["k3", "priya", [13, "8:20"], "I have two copies. Who needs one?"],
    ["k4", ME, [13, "8:45"], "Me, please."],
    ["k5", "nora", 510, "Chapters 1 to 4 until Thursday?"],
    ["k6", "priya", 502, "Yes. Chapter 3 is long."],
    ["k7", "nora", 498, "We meet at my place at seven. There is soup."],
    ["k8", "jonas", 490, "I bring bread."],
  ],
  priya: [
    ["p1", "priya", [3, "11:10"], { text: "This is the person who repaired my roof.", contact: "tomas" }],
    ["p2", ME, [3, "11:12"], "I know Tomas. We repair a boat together."],
    ["p3", "priya", [3, "11:13"], { sticker: "ph-silver/016" }],
  ],
  releases: [
    [
      "n1",
      "channel",
      [16, "10:00"],
      "**5.2**\n\n- The search finds words with typing errors\n- The export writes one file for each project",
    ],
    ["n2", "channel", [4, "10:00"], "**5.2.1**\n\n- Fixed: the export stopped at 500 projects"],
  ],
  nora: [
    ["q1", "nora", [31, "18:00"], "Do you have the bread recipe from the summer?"],
    ["q2", ME, [31, "18:22"], "You gave it to me. I will send it back."],
    ["q3", "nora", [31, "18:23"], { sticker: "ph-silver/077" }],
  ],
  flat: [
    ["f1", "leo", [64, "9:00"], "I gave the keys back. The deposit comes in two weeks."],
    ["f2", ME, [63, "12:10"], "It is here. I sent you your half."],
  ],
};

type Options = Partial<Chat> & { unread?: number };
const group = (title: string, ids: readonly string[], options: Options = {}): Options => ({
  kind: "group",
  title,
  members: [
    { id: ids[0]!, role: "owner" },
    ...ids
      .slice(1)
      .map((id, index) => ({ id, role: index === 0 ? ("admin" as const) : ("member" as const) })),
  ],
  ...options,
});
const person = (id: string, options: Options = {}): Options => ({
  kind: "person",
  title: personName(id),
  members: [{ id, role: "member" }],
  ...options,
});

const chats: Record<string, Options> = {
  ridge: group("Ridge walk", ["ada", "tomas", "mei", "leo"], {
    about: "North ridge on Saturday",
    image: "media/ridge.webp",
    pinned: true,
    unread: 2,
    pinnedMessages: ["r10"],
  }),
  ada: person("ada", { pinned: true }),
  frontend: group("Frontend team", ["mei", "sam", "priya"], {
    about: "Questions, reviews, and releases",
  }),
  boat: group("Boat repair", ["tomas", "leo"], { image: "media/coast.webp" }),
  mei: person("mei", { unread: 2, draft: "Which one? I have" }),
  trails: {
    kind: "channel",
    title: "Trail conditions",
    about: "Each morning at seven",
    image: "media/snow.webp",
    subscribers: 4310,
    muted: true,
    unread: 1,
  },
  saved: { kind: "saved", title: "Saved messages" },
  sam: person("sam"),
  jonas: person("jonas"),
  books: group("Book club", ["nora", "priya", "jonas"], {
    image: "media/autumn.webp",
    muted: true,
    unread: 4,
  }),
  priya: person("priya"),
  releases: {
    kind: "channel",
    title: "Release notes",
    about: "Changes of each version",
    subscribers: 960,
  },
  leo: person("leo"),
  tomas: person("tomas"),
  nora: person("nora", { archived: true }),
  flat: group("Old flat", ["leo"], { archived: true }),
};

function toTime(when: When, now: number): number {
  if (typeof when === "number") return now - when * 60_000;
  const [hours = 0, minutes = 0] = when[1].split(":").map(Number);
  const date = new Date(now);
  date.setDate(date.getDate() - when[0]);
  date.setHours(hours, minutes, 0, 0);
  return date.getTime();
}

function createMessages(lines: readonly Line[], now: number): Message[] {
  let time = 0;
  return lines.map(([id, author, when, content]) => {
    // Shortly after midnight, "yesterday evening" can be later than "some hours ago".
    time = Math.max(toTime(when, now), time + 60_000);
    return {
      id,
      author,
      time,
      ...(author === ME && { status: id === "j2" ? ("sent" as const) : ("read" as const) }),
      ...(typeof content === "string" ? { text: content } : content),
    };
  });
}

export const defaultFolders: Folder[] = [
  { id: "work", name: "Work", chats: ["frontend", "mei", "sam", "priya", "releases"] },
  { id: "trips", name: "Trips", chats: ["ridge", "boat", "trails"] },
];

/** The same chats for each start time. */
export function createSeed(now: number): { chats: Record<string, Chat>; messages: Messages } {
  const messages = Object.fromEntries(
    Object.keys(chats).map((id) => [
      id,
      id === "frontend" ? createLongChat(now) : createMessages(conversations[id] ?? [], now),
    ]),
  );
  return {
    messages,
    chats: Object.fromEntries(
      Object.entries(chats).map(([id, { unread = 0, ...options }]) => {
        const list = messages[id]!;
        const chat: Chat = {
          id,
          kind: "person",
          title: id,
          members: [],
          pinned: false,
          muted: false,
          archived: false,
          readTime: list.at(-1 - unread)?.time ?? now,
          markedUnread: false,
          draft: "",
          pinnedMessages: [],
          ...options,
        };
        return [id, chat];
      }),
    ),
  };
}
