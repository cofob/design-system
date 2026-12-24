import { InputRule, inputRules, textblockTypeInputRule, wrappingInputRule } from "prosemirror-inputrules";
import type { Attrs, MarkType, Schema } from "prosemirror-model";
import { Selection, type Command, type Plugin } from "prosemirror-state";

import type { MarkdownCodec } from "./markdown.js";
import { completeLinkUrl, encodeUrl, isSafeImageUrl, isSafeLinkUrl } from "./url.js";

/** Whether the text before the match has an open backtick. Markup in unfinished code stays as text. */
function inOpenCode(match: RegExpMatchArray): boolean {
  const before = (match.input ?? "").slice(0, match.index);
  return (before.match(/`/gu)?.length ?? 0) % 2 === 1;
}

/** Turns closed inline markup into a mark. The groups are the text before, the opening markup, and the content. */
function markRule(
  pattern: RegExp,
  type: MarkType,
  attributes: (match: RegExpMatchArray) => Attrs | null | false = () => null,
): InputRule {
  return new InputRule(
    pattern,
    (state, match, start, end) => {
      const [, before = "", opening = "", content = ""] = match;
      const attrs = attributes(match);
      if (attrs === false || inOpenCode(match)) return null;
      const from = start + before.length;
      const contentStart = from + opening.length;
      const contentEnd = contentStart + content.length;
      const tr = state.tr.delete(contentEnd, end).delete(from, contentStart);
      return tr.addMark(from, from + content.length, type.create(attrs)).removeStoredMark(type);
    },
    { inCodeMark: false },
  );
}

const fencePattern = /^```([\w+#.-]*)$/u;

/** Makes a code block when the user presses Enter after three backticks and an optional language. */
export function openCodeBlock(schema: Schema): Command {
  return (state, dispatch) => {
    const { $from, empty } = state.selection;
    const type = schema.nodes.code_block;
    const match = fencePattern.exec($from.parent.textContent);
    if (!type || !match || !empty || $from.parent.type !== schema.nodes.paragraph) return false;
    if ($from.parentOffset !== $from.parent.content.size) return false;
    const container = $from.node(-1);
    if (!container.canReplaceWith($from.index(-1), $from.indexAfter(-1), type)) return false;
    dispatch?.(
      state.tr
        .delete($from.start(), $from.end())
        .setBlockType($from.start(), $from.start(), type, { language: match[1] ?? "" }),
    );
    return true;
  };
}

export function createInputRules({ schema, formats, headingLevels, linkProtocols }: MarkdownCodec): Plugin {
  const { nodes, marks } = schema;
  const rules: InputRule[] = [];

  if (nodes.heading) {
    const hashes = headingLevels.map((level) => `#{${level}}`).join("|");
    rules.push(
      textblockTypeInputRule(new RegExp(`^(${hashes})\\s$`, "u"), nodes.heading, (match) => ({
        level: match[1]?.length ?? 1,
      })),
    );
  }
  if (nodes.blockquote) rules.push(wrappingInputRule(/^\s*>\s$/u, nodes.blockquote));
  if (nodes.bullet_list) rules.push(wrappingInputRule(/^\s*[-+*]\s$/u, nodes.bullet_list));
  if (nodes.ordered_list) {
    rules.push(
      wrappingInputRule(
        /^\s*(\d{1,9})[.)]\s$/u,
        nodes.ordered_list,
        (match) => ({ order: Number(match[1]) }),
        (match, node) => node.childCount + (node.attrs.order as number) === Number(match[1]),
      ),
    );
  }
  const { list_item: item, bullet_list: bulletList } = nodes;
  if (item && bulletList && formats.has("task-list")) {
    rules.push(
      new InputRule(/^\s*\[([ xX]?)\]\s$/u, (state, match, start, end) => {
        const checked = match[1]?.toLowerCase() === "x";
        const tr = state.tr.delete(start, end);
        const $start = tr.doc.resolve(start);
        if ($start.node(-1).type === item && $start.index(-1) === 0) {
          return tr.setNodeMarkup($start.before(-1), null, { checked });
        }
        const range = $start.blockRange();
        if (!range || !$start.parent.type.isTextblock) return null;
        if (!range.parent.canReplaceWith(range.startIndex, range.endIndex, bulletList)) return null;
        return tr.wrap(range, [{ type: bulletList }, { type: item, attrs: { checked } }]);
      }),
    );
  }
  if (nodes.code_block) {
    rules.push(
      textblockTypeInputRule(/^```([\w+#.-]*)\s$/u, nodes.code_block, (match) => ({
        language: match[1] ?? "",
      })),
    );
  }
  const { horizontal_rule: separator, paragraph } = nodes;
  if (separator && paragraph) {
    rules.push(
      new InputRule(/^(?:---|\*\*\*|___)$/u, (state, _match, start) => {
        const $start = state.doc.resolve(start);
        const container = $start.node(-1);
        const index = $start.index(-1);
        if ($start.parent.type !== paragraph || $start.parent.content.size > 3) return null;
        if (!container.canReplaceWith(index, index + 1, separator)) return null;
        const tr = state.tr.replaceWith($start.before(), $start.after(), [
          separator.create(),
          paragraph.create(),
        ]);
        return tr.setSelection(Selection.near(tr.doc.resolve($start.before() + 1), 1));
      }),
    );
  }

  if (nodes.image) {
    const image = nodes.image;
    rules.push(
      new InputRule(
        /!\[([^\]]*)\]\(([^()\s]+)\)$/u,
        (state, match, start, end) => {
          const src = match[2] ?? "";
          if (!isSafeImageUrl(src) || inOpenCode(match)) return null;
          return state.tr.replaceWith(start, end, image.create({ src: encodeUrl(src), alt: match[1] ?? "" }));
        },
        { inCodeMark: false },
      ),
    );
  }
  if (marks.link) {
    const link = marks.link;
    rules.push(
      markRule(/(^|[^!\\])(\[)([^[\]]+)\]\(([^()\s]+)\)$/u, link, (match) => {
        const href = completeLinkUrl(match[4] ?? "", linkProtocols);
        return href !== null && { href };
      }),
      new InputRule(
        /(?:^|\s)(https?:\/\/[^\s<>]*[^\s<>.,;:!?)])([.,;:!?)]*)(\s)$/u,
        (state, match, _start, end, text) => {
          const [, url = "", tail = "", space = " "] = match;
          const to = end - tail.length - (text ? 0 : space.length);
          const from = to - url.length;
          if (!isSafeLinkUrl(url, linkProtocols) || state.doc.rangeHasMark(from, to, link)) return null;
          const tr = state.tr;
          if (text) tr.insertText(text, end);
          return tr.addMark(from, to, link.create({ href: encodeUrl(url) }));
        },
        { inCodeMark: false },
      ),
    );
  }
  if (marks.strong) {
    rules.push(
      markRule(/(^|[^*\\])(\*\*)([^*\s](?:[^*]*[^*\s])?)\*\*$/u, marks.strong),
      markRule(/(^|[^\p{L}\p{N}_\\])(__)([^_\s](?:[^_]*[^_\s])?)__$/u, marks.strong),
    );
  }
  if (marks.em) {
    rules.push(
      markRule(/(^|[^*\\])(\*)([^*\s](?:[^*]*[^*\s])?)\*$/u, marks.em),
      markRule(/(^|[^\p{L}\p{N}_\\])(_)([^_\s](?:[^_]*[^_\s])?)_$/u, marks.em),
    );
  }
  if (marks.strikethrough) {
    rules.push(markRule(/(^|[^~\\])(~~)([^~\s](?:[^~]*[^~\s])?)~~$/u, marks.strikethrough));
  }
  if (marks.code) rules.push(markRule(/(^|[^`\\])(`)([^`]*[^`\s][^`]*)`$/u, marks.code));
  return inputRules({ rules });
}
