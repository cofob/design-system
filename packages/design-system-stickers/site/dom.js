export function element(tag, properties = {}, ...children) {
  const node = Object.assign(document.createElement(tag), properties);
  node.append(...children);
  return node;
}

/** Asks for the color form of characters such as ☺, which are text by default. */
export const colorEmoji = (emoji) =>
  /^(?!\p{Emoji_Presentation})\p{Emoji}$/u.test(emoji) ? `${emoji}\ufe0f` : emoji;
