/** The stickers of the picker. `sticker-files.ts` has the media and loads when a sticker is shown. */
export const stickerGroups = [
  {
    id: "animated-chris",
    label: "Mouse",
    items: {
      "002": ["Surprised", "👀"],
      "004": ["Laughing", "😄"],
      "010": ["Birthday cake", "🎂"],
      "012": ["Camera", "📷"],
      "013": ["Cheese", "🧀"],
      "015": ["Confused", "🤔"],
      "017": ["Alarmed", "❗"],
      "026": ["Thumbs up", "👍"],
      "027": ["Coffee", "☕"],
      "029": ["Happy", "😊"],
      "035": ["Big smile", "😁"],
    },
  },
  {
    id: "ph-silver",
    label: "Fox",
    items: {
      "001": ["Loud fox", "😮"],
      "011": ["Hungry fox", "😋"],
      "016": ["Laughing fox", "😄"],
      "020": ["Tired fox", "😴"],
      "021": ["Sleeping fox", "💤"],
      "033": ["Serious fox", "😐"],
      "040": ["Doubtful fox", "🤨"],
      "072": ["Calm fox", "🙂"],
      "073": ["Curious fox", "🤔"],
      "076": ["Joking fox", "😝"],
      "077": ["Content fox", "😊"],
      "083": ["Fox in autumn", "🍂"],
      "104": ["Two foxes", "🤗"],
    },
  },
].map(({ id, label, items }) => ({
  id,
  label,
  items: Object.entries(items).map(([number, [name = "", emoji = ""]]) => ({
    id: `${id}/${number}`,
    label: name,
    emoji,
  })),
}));

export const findSticker = (id: string) =>
  stickerGroups.flatMap(({ items }) => items).find((sticker) => sticker.id === id);
