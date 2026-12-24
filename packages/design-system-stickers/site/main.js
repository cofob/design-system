// The catalog has thousands of animations, so the lists show only still images. A video exists only for the item
// under the pointer or with the focus, and for the open dialog.
import { createAnimatedStickerController, initDesignSystem } from "@cofob/design-system-css";

import { colorEmoji, element } from "./dom.js";
import { createGrid } from "./grid.js";
import { createPicker } from "./picker.js";
import { snippets } from "./snippets.js";

const byId = (id) => document.getElementById(id);
const packs = JSON.parse(byId("packs-data").textContent);
const dialog = byId("item");
const FORMATS = {
  original: "Original",
  webm: "WebM",
  animatedWebp: "Animated WebP",
  webp: "WebP",
  jpg: "JPEG",
  svg: "SVG",
};

const countText = (count, type) =>
  type === "emoji" ? `${count} emoji` : `${count} ${count === 1 ? "sticker" : "stickers"}`;

/** The markup of a paused AnimatedSticker, AnimatedEmoji, or InlineEmoji. */
function media({ src, firstFrameSrc, width, height, repaint }) {
  const image = element("img", { alt: "", width, height, loading: "lazy", decoding: "async" });
  image.src = firstFrameSrc ?? src;
  const root = element("span", { className: "catalog-media" });
  if (firstFrameSrc) {
    root.classList.add("cf-animated-sticker");
    root.append(element("span", { className: "cf-animated-sticker__skeleton" }, image));
  } else root.append(image);
  if (repaint) {
    root.classList.add(firstFrameSrc ? "cf-animated-emoji" : "cf-inline-emoji");
    root.dataset.repaint = "true";
  }
  root.setAttribute("aria-hidden", "true");
  return root;
}

/** Plays the animation until the returned function runs. */
function play(root, { src, width, height }) {
  const video = element("video", { width, height, muted: true, loop: true, playsInline: true });
  video.dataset.cfAnimatedStickerVideo = "";
  video.dataset.cfAnimatedStickerSrc = src;
  root.append(video);
  const controller = createAnimatedStickerController(root);
  return () => {
    controller.destroy();
    // Without a source, load() stops the download and frees the decoder.
    video.removeAttribute("src");
    video.load();
    video.remove();
  };
}

/** The copy controller of the design system handles the click. */
function copyButton([label, code]) {
  const button = element(
    "button",
    { className: "cf-button", type: "button" },
    element("span", { className: "cf-copy-button__icon", ariaHidden: "true" }),
    element("span", { textContent: `Copy ${label}` }),
  );
  button.lastChild.dataset.cfCopyLabel = "";
  Object.assign(button.dataset, {
    cfCopyButton: "",
    variant: "secondary",
    size: "sm",
    copyValue: code,
    copyLabel: `Copy ${label}`,
    copiedAriaLabel: `${label} copied`,
  });
  const status = element("span", { className: "cf-visually-hidden", ariaLive: "polite" });
  status.dataset.cfCopyStatus = "";
  const root = element("span", { className: "cf-copy-button" }, button, status);
  root.dataset.cfCopyScope = "";
  return root;
}

let previewButton;
let stopPreview = () => {};
function preview(button, item) {
  stopPreview();
  previewButton = button;
  const stop = play(button.querySelector(".catalog-media"), item);
  stopPreview = () => {
    stop();
    previewButton = undefined;
    stopPreview = () => {};
  };
}

let stopDialog = () => {};
dialog.addEventListener("close", () => stopDialog());

async function openItem(item) {
  const slug = item.id.slice(0, item.id.indexOf("/"));
  stopPreview();
  stopDialog();
  byId("item-title").textContent = `${item.alt} ${item.id}`.trim();
  const root = media(item);
  byId("item-media").replaceChildren(root);
  byId("item-formats").replaceChildren();
  byId("item-description").replaceChildren();
  byId("item-code").replaceChildren();
  const pack = packs.find((candidate) => candidate.slug === slug);
  byId("item-pack").href = `#${slug}`;
  byId("item-pack").textContent = pack.title;
  byId("item-emoji").href = routeHash({ view: "items", emoji: plainEmoji(item.alt) });
  byId("item-emoji").textContent = `All with ${item.alt}`;
  dialog.showModal();
  const stop = item.firstFrameSrc ? play(root, item) : () => {};
  stopDialog = () => {
    stop();
    stopDialog = () => {};
  };
  try {
    const { stickers } = await loadJson(`catalogs/${slug}.json`);
    const asset = stickers.find(({ id }) => id === item.id);
    if (!dialog.open || byId("item-media").firstChild !== root) return;
    byId("item-description").replaceChildren(
      ...Object.entries(asset.alt?.long ?? {}).map(([lang, textContent]) =>
        element("p", { className: "cf-text", lang, textContent }),
      ),
    );
    const code = snippets(asset, slug, (file) => new URL(`/${file}`, pack.items).href);
    byId("item-code").replaceChildren(...Object.entries(code).map(copyButton));
    byId("item-formats").replaceChildren(
      ...Object.entries(FORMATS)
        .filter(([format]) => asset.files[format])
        .map(([format, label]) =>
          element(
            "li",
            {},
            element("a", {
              className: "cf-link",
              href: asset.files[format],
              target: "_blank",
              rel: "noreferrer",
              textContent: label,
            }),
          ),
        ),
    );
  } catch {
    byId("item-formats").replaceChildren(element("li", { textContent: "The files did not load." }));
  }
}

const requests = new Map();
function loadJson(path) {
  if (!requests.has(path)) {
    const request = fetch(path).then((response) => {
      if (!response.ok) throw new Error(`${path}: status ${response.status}`);
      return response.json();
    });
    request.catch(() => requests.delete(path));
    requests.set(path, request);
  }
  return requests.get(path);
}

function itemButton(item) {
  const button = element(
    "button",
    {
      className: "catalog-item",
      type: "button",
      ariaLabel: `${item.alt} ${item.description?.en || item.id}`,
    },
    media(item),
  );
  button.addEventListener("click", () => openItem(item));
  if (item.firstFrameSrc) {
    button.addEventListener("pointerenter", (event) => {
      if (event.pointerType === "mouse") preview(button, item);
    });
    button.addEventListener("pointerleave", () => stopPreview());
    button.addEventListener("focus", () => {
      if (button.matches(":focus-visible")) preview(button, item);
    });
    button.addEventListener("blur", () => stopPreview());
  }
  return button;
}

const gridOptions = {
  renderItem: itemButton,
  onRemove(node) {
    if (previewButton && node.contains(previewButton)) stopPreview();
  },
};
const itemsGrid = createGrid(byId("items-list"), {
  ...gridOptions,
  renderItem: (row) => itemButton(searchItem(row)),
});
const packGrid = createGrid(byId("pack-list"), gridOptions);

// The address does not have these two options, so a link never shows such items to another person.
const options = { nsfw: false, meta: false };
const isVisible = (item) => (options.nsfw || !item.nsfw) && (options.meta || !item.meta);
function visibleCount({ count, nsfw, meta, nsfwAndMeta }) {
  if (options.nsfw) return options.meta ? count : count - meta;
  return options.meta ? count - nsfw : count - nsfw - meta + nsfwAndMeta;
}

const packItems = packs.map((pack) => {
  const count = element("span");
  const link = element(
    "a",
    { className: "catalog-item", href: `#${pack.slug}` },
    media({ src: pack.cover, width: 192, height: 192, repaint: pack.repaint }),
    element("span", { className: "catalog-item__title", textContent: pack.title }),
    count,
  );
  return { pack, count, node: element("li", {}, link), text: `${pack.title} ${pack.slug}`.toLowerCase() };
});
byId("packs-list").append(...packItems.map(({ node }) => node));

const plainEmoji = (emoji) => emoji.replaceAll("\ufe0f", "");

// Without the last vowels, a Russian word also finds its other forms: "лиса" finds "лисы" and "лисёнок".
const RUSSIAN_ENDING = /^(\p{Script=Cyrillic}{3,}?)[аеиоуыэюяьй]{1,2}$/u;
const searchText = (text) => plainEmoji(text).toLowerCase().replaceAll("ё", "е");

/** The descriptions in the languages of the query. A space is before each word, to find the start of words. */
const loadTexts = (query) =>
  Promise.all(
    (/\p{Script=Cyrillic}/u.test(query) ? ["ru"] : ["en", "pl"]).map(async (language) => {
      const file = await loadJson(`search/text.${language}.json`);
      file.words ??= file.items.map((text) => ` ${searchText(text).replace(/[^\p{L}\p{N}]+/gu, " ")}`);
      return file.words;
    }),
  );

/** Loads the indexes of all items. The first view does not need them. */
let search;
async function loadSearch() {
  const [{ groups, emoji }, { packs: slugs, items }, { items: descriptions }] = await Promise.all([
    loadJson("search/emoji.json"),
    loadJson("search/items.json"),
    loadJson("search/text.en.json"),
  ]);
  search ??= {
    groups,
    emoji,
    items,
    // The place of an item is its place in the files with the descriptions.
    index: new Map(items.map((item, index) => [item, index])),
    descriptions,
    packs: slugs.map((slug) => packItems.find(({ pack }) => pack.slug === slug)),
    text: emoji.map(({ emoji: character, name, keywords }) => searchText(`${character} ${name} ${keywords}`)),
  };
  return search;
}

/** The fields of search/items.json as the props of a component. */
function searchItem(row) {
  const [packIndex, position, emojiIndex, still, animation, repaint] = row;
  const { pack } = search.packs[packIndex];
  const id = `${pack.slug}/${position}`;
  const size = pack.type === "emoji" ? 100 : 192;
  return {
    id,
    alt: colorEmoji(search.emoji[emojiIndex].emoji),
    ...(animation
      ? { src: `${id}.${animation}.webm`, firstFrameSrc: `${id}.first-frame.${still}.webp` }
      : { src: `${id}.${still}.webp` }),
    width: size,
    height: size,
    repaint,
    description: { en: search.descriptions[search.index.get(row)] },
  };
}

// The address has the filters, so that a link and the Back button keep them: #/?view=items&emoji=🦊
function routeHash(filters) {
  const parameters = new URLSearchParams(Object.entries(filters).filter(([, value]) => value));
  return parameters.size > 0 ? `#/?${parameters}` : "#";
}

function readFilters() {
  const parameters = new URLSearchParams(location.hash.startsWith("#/?") ? location.hash.slice(3) : "");
  return Object.fromEntries(
    ["view", "q", "type", "animated", "emoji"].map((name) => [name, parameters.get(name) ?? ""]),
  );
}

function controlValues() {
  const checked = (id) => byId(id).querySelector(":checked").value;
  return {
    view: checked("views"),
    q: byId("query").value.trim(),
    type: checked("types"),
    animated: byId("animated").checked ? "1" : "",
    emoji: readFilters().emoji,
  };
}

function setControls({ view, q, type, animated, emoji }) {
  const check = (id, value) => {
    const inputs = [...byId(id).querySelectorAll("input")];
    (inputs.find((input) => input.value === value) ?? inputs[0]).checked = true;
  };
  check("views", view);
  check("types", type);
  // Without this check, the caret moves to the end while the user types.
  if (byId("query").value.trim() !== q) byId("query").value = q;
  byId("animated").checked = Boolean(animated);
  byId("emoji-tag").hidden = !emoji;
  byId("emoji-value").textContent = colorEmoji(emoji);
}

function showPacks({ q, type, animated }) {
  const query = q.toLowerCase();
  let visible = 0;
  for (const { pack, node, count, text } of packItems) {
    count.textContent = countText(visibleCount(pack), pack.type);
    node.hidden = !(
      text.includes(query) &&
      visibleCount(pack) > 0 &&
      (!type || pack.type === type) &&
      (!animated || pack.animated > 0)
    );
    if (!node.hidden) visible += 1;
  }
  byId("count").textContent = visible === 1 ? "1 pack" : `${visible} packs`;
}

const readTags = (tags = 0) => ({ nsfw: (tags & 1) > 0, meta: (tags & 2) > 0 });

let shownItems = "";
let listRequest = 0;
async function showItems(filters) {
  const request = ++listRequest;
  if (!search) byId("count").textContent = "Loading";
  const words = searchText(filters.q)
    .split(/\s+/u)
    .filter(Boolean)
    .map((word) => word.replace(RUSSIAN_ENDING, "$1"));
  let texts;
  try {
    [, texts] = await Promise.all([loadSearch(), words.length > 0 ? loadTexts(filters.q) : []]);
  } catch {
    if (request === listRequest) byId("count").textContent = "The items did not load. Reload the page.";
    return;
  }
  // A newer filter or another view replaced this one.
  if (request !== listRequest) return;
  const { q, type, animated, emoji } = filters;
  const packMatches = words.map((word) => search.packs.map(({ text }) => searchText(text).includes(word)));
  const packTypes = search.packs.map(({ pack }) => !type || pack.type === type);
  const emojiMatches = words.map((word) => search.text.map((text) => text.includes(word)));
  const wanted = emoji ? search.emoji.findIndex((entry) => entry.emoji === plainEmoji(emoji)) : undefined;
  const found = search.items.filter(
    ([pack, , character, , animation, , tags], index) =>
      isVisible(readTags(tags)) &&
      packTypes[pack] &&
      (!animated || animation) &&
      (wanted === undefined || character === wanted) &&
      words.every(
        (word, place) =>
          packMatches[place][pack] ||
          emojiMatches[place][character] ||
          texts.some((text) => text[index].includes(` ${word}`)),
      ),
  );
  byId("count").textContent = found.length === 1 ? "1 item" : `${found.length.toLocaleString("en")} items`;
  const key = JSON.stringify([q, type, animated, emoji, options]);
  if (key !== shownItems) itemsGrid.setItems(found, type === "emoji");
  shownItems = key;
}

function showList() {
  const filters = readFilters();
  setControls(filters);
  const items = filters.view === "items";
  byId("packs-list").hidden = items;
  byId("items-list").hidden = !items;
  stopPreview();
  if (items) return showItems(filters);
  listRequest += 1;
  showPacks(filters);
}

/** Typing replaces the address. A new view is a new entry in the history. */
function changeFilters(changes, push = false) {
  const hash = routeHash({ ...controlValues(), ...changes });
  history[push ? "pushState" : "replaceState"](null, "", hash);
  void showList();
}

byId("query").addEventListener("input", () => changeFilters({}));
byId("types").addEventListener("change", () => changeFilters({}));
byId("animated").addEventListener("change", () => changeFilters({}));
// Packs do not have one emoji, so this filter works only for items.
byId("views").addEventListener("change", () => {
  const { view } = controlValues();
  changeFilters(view === "items" ? {} : { emoji: "" }, true);
});
byId("emoji-remove").addEventListener("click", () => {
  changeFilters({ emoji: "" });
  byId("emoji-open").focus();
});

const picker = createPicker({
  popover: byId("emoji-picker"),
  input: byId("emoji-query"),
  list: byId("emoji-list"),
  status: byId("emoji-status"),
  onSelect: (emoji) => changeFilters({ view: "items", emoji }, true),
});
let pickerOptions = "";
byId("emoji-picker").addEventListener("beforetoggle", async (event) => {
  if (event.newState !== "open") return;
  try {
    const { groups, emoji, items } = await loadSearch();
    // The picker has the emoji of the items that the options show.
    const key = JSON.stringify(options);
    if (key !== pickerOptions) {
      const counts = emoji.map(() => 0);
      for (const [, , character, , , , tags] of items) if (isVisible(readTags(tags))) counts[character] += 1;
      picker.setData({
        groups,
        emoji: emoji
          .map((entry, index) => ({ ...entry, count: counts[index] }))
          .filter(({ count }) => count > 0),
      });
      pickerOptions = key;
    }
    picker.reset();
  } catch {
    picker.fail();
  }
});

let openPack;
function showPackItems() {
  const { pack, items } = openPack;
  const visible = items.filter(isVisible);
  const total = countText(items.length, pack.type);
  byId("pack-count").textContent = visible.length === items.length ? total : `${visible.length} of ${total}`;
  packGrid.setItems(visible, pack.type === "emoji");
}

for (const input of document.querySelectorAll("[data-option]")) {
  input.addEventListener("change", () => {
    const { option } = input.dataset;
    options[option] = input.checked;
    // Both views have the same options.
    for (const other of document.querySelectorAll(`[data-option="${option}"]`)) other.checked = input.checked;
    if (byId("pack").hidden) void showList();
    else if (openPack) showPackItems();
  });
}

let listScroll = 0;
async function showPack(pack, focusTitle) {
  byId("pack-title").textContent = pack.title;
  byId("pack-count").textContent = "Loading";
  byId("pack-source").hidden = true;
  openPack = undefined;
  packGrid.setItems([]);
  scrollTo({ top: 0, behavior: "instant" });
  if (focusTitle) byId("pack-title").focus({ preventScroll: true });
  try {
    const { pack: source, items } = await loadJson(`design-system/packs/${pack.slug}.json`);
    if (location.hash !== `#${pack.slug}`) return;
    openPack = { pack, items };
    showPackItems();
    byId("pack-source").href = source.sourceUrl;
    byId("pack-source").hidden = false;
  } catch {
    byId("pack-count").textContent = "The pack did not load. Reload the page.";
  }
}

async function showRoute(event) {
  stopPreview();
  if (dialog.open) dialog.close();
  const wasPack = !byId("pack").hidden;
  const pack = packs.find(({ slug }) => location.hash === `#${slug}`);
  if (!wasPack) listScroll = scrollY;
  byId("packs").hidden = Boolean(pack);
  byId("pack").hidden = !pack;
  document.title = pack ? pack.title : "Stickers and emoji";
  if (pack) {
    listRequest += 1;
    return showPack(pack, Boolean(event));
  }
  const previous = shownItems;
  await showList();
  if (!wasPack) {
    // A link in the dialog opened a different list.
    if (event && previous !== shownItems) scrollTo({ top: 0, behavior: "instant" });
    return;
  }
  byId("list-title").focus({ preventScroll: true });
  // The link to all items with an emoji opens a different list, which starts at the top.
  const same = byId("items-list").hidden || previous === shownItems;
  scrollTo({ top: same ? listScroll : 0, behavior: "instant" });
}

initDesignSystem(document);
addEventListener("hashchange", showRoute);
void showRoute();
