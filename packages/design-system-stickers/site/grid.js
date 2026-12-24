// A grid that has only the rows near the viewport in the document, for lists with thousands of items.
const GAP = 12;
const OVERSCAN = 400;

export function createGrid(list, { renderItem, onRemove }) {
  let items = [];
  let minimum = 160;
  let nodes = new Map();
  let frame = 0;

  function update() {
    frame = 0;
    const width = list.clientWidth;
    if (width === 0) return;
    const columns = Math.max(2, Math.floor((width + GAP) / (minimum + GAP)));
    const size = (width - GAP * (columns - 1)) / columns;
    const row = size + GAP;
    list.style.blockSize = `${Math.max(0, Math.ceil(items.length / columns) * row - GAP)}px`;

    const top = list.getBoundingClientRect().top;
    const first = Math.max(0, Math.floor((-top - OVERSCAN) / row)) * columns;
    const last = Math.min(items.length, Math.ceil((innerHeight - top + OVERSCAN) / row) * columns);
    const wanted = new Set();
    for (let index = first; index < last; index += 1) wanted.add(index);
    // The item with the focus stays, so that the keyboard does not lose its place.
    for (const [index, node] of nodes) {
      if (wanted.has(index)) continue;
      if (node.contains(document.activeElement)) wanted.add(index);
      else {
        onRemove(node);
        node.remove();
        nodes.delete(index);
      }
    }
    let previous = null;
    for (const index of [...wanted].sort((left, right) => left - right)) {
      let node = nodes.get(index);
      if (!node) {
        node = document.createElement("li");
        node.setAttribute("aria-posinset", index + 1);
        node.setAttribute("aria-setsize", items.length);
        node.append(renderItem(items[index]));
        nodes.set(index, node);
        // The order in the document is the order of the Tab key.
        if (previous) previous.after(node);
        else list.prepend(node);
      }
      node.style.inlineSize = `${size}px`;
      node.style.blockSize = `${size}px`;
      node.style.translate = `${(index % columns) * row}px ${Math.floor(index / columns) * row}px`;
      previous = node;
    }
  }

  const schedule = () => {
    frame ||= requestAnimationFrame(update);
  };
  addEventListener("scroll", schedule, { passive: true });
  addEventListener("resize", schedule);
  new ResizeObserver(schedule).observe(list);

  return {
    setItems(next, small = false) {
      for (const node of nodes.values()) onRemove(node);
      list.replaceChildren();
      nodes = new Map();
      items = next;
      minimum = small ? 80 : 144;
      update();
    },
  };
}
