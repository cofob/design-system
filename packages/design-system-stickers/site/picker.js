// The emoji of the catalog in groups, with a search by name in English and Russian.
import { colorEmoji, element } from "./dom.js";

export function createPicker({ popover, input, list, status, onSelect }) {
  let buttons = [];
  let sections = [];

  function select(emoji) {
    popover.hidePopover();
    onSelect(emoji);
  }

  function filter() {
    const query = input.value.trim().toLowerCase();
    for (const { button, text } of buttons) button.hidden = !text.includes(query);
    for (const { section, items } of sections) section.hidden = items.every(({ button }) => button.hidden);
    const visible = buttons.filter(({ button }) => !button.hidden);
    status.textContent = visible.length === 0 ? "No emoji with this name." : "";
    for (const { button } of buttons) button.tabIndex = -1;
    if (visible[0]) visible[0].button.tabIndex = 0;
  }

  /** Up and down go to the nearest button in the next row, because the groups have different lengths. */
  function neighbor(current, key) {
    const visible = buttons.map(({ button }) => button).filter((button) => !button.hidden);
    const index = visible.indexOf(current);
    if (key === "ArrowRight") return visible[index + 1];
    if (key === "ArrowLeft") return visible[index - 1];
    if (key === "Home") return visible[0];
    if (key === "End") return visible.at(-1);
    const { left, top } = current.getBoundingClientRect();
    const down = key === "ArrowDown";
    const candidates = down ? visible.slice(index + 1) : visible.slice(0, index).reverse();
    let row;
    let best;
    for (const button of candidates) {
      const box = button.getBoundingClientRect();
      if (Math.abs(box.top - top) < 2) continue;
      row ??= box.top;
      if (Math.abs(box.top - row) > 2) break;
      if (!best || Math.abs(box.left - left) < Math.abs(best.left - left)) best = { button, left: box.left };
    }
    return best?.button;
  }

  input.addEventListener("input", filter);
  input.addEventListener("keydown", (event) => {
    const first = buttons.find(({ button }) => !button.hidden)?.button;
    if (event.key === "ArrowDown") first?.focus();
    else if (event.key === "Enter" && input.value.trim()) first?.click();
    else return;
    event.preventDefault();
  });
  list.addEventListener("keydown", (event) => {
    if (!["ArrowRight", "ArrowLeft", "ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    const next = neighbor(event.target, event.key);
    if (next) next.focus();
    else if (event.key === "ArrowUp") input.focus();
  });
  list.addEventListener("focusin", ({ target }) => {
    for (const { button } of buttons) button.tabIndex = button === target ? 0 : -1;
  });

  return {
    setData({ groups, emoji }) {
      buttons = emoji.map((entry) => {
        const button = element("button", {
          type: "button",
          className: "catalog-emoji",
          textContent: colorEmoji(entry.emoji),
          title: `${entry.name}, ${entry.count}`,
          ariaLabel: `${entry.name}, ${entry.count}`,
        });
        button.addEventListener("click", () => select(entry.emoji));
        return {
          button,
          group: entry.group,
          text: `${entry.emoji} ${entry.name} ${entry.keywords}`.toLowerCase(),
        };
      });
      sections = groups.map((title, group) => {
        const items = buttons.filter((button) => button.group === group);
        const heading = element("h2", { id: `emoji-group-${group}`, textContent: title });
        const grid = element(
          "div",
          { className: "catalog-emoji-grid" },
          ...items.map(({ button }) => button),
        );
        const section = element("section", {}, heading, grid);
        section.setAttribute("aria-labelledby", heading.id);
        return { section, items };
      });
      list.replaceChildren(...sections.map(({ section }) => section));
      filter();
    },
    reset() {
      input.value = "";
      filter();
      list.scrollTop = 0;
    },
    fail() {
      status.textContent = "The emoji did not load. Reload the page.";
    },
  };
}
