const entities = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" };

class Html {
  constructor(text) {
    this.text = text;
  }
  toString() {
    return this.text;
  }
}

function toText(value) {
  if (value === undefined || value === null || value === false) return "";
  if (Array.isArray(value)) return value.map(toText).join("");
  return value instanceof Html ? value.text : String(value).replace(/[&<>"]/g, (sign) => entities[sign]);
}

/** Escapes all values. Results of `html` and lists of them stay as they are. */
export const html = (strings, ...values) =>
  new Html(strings.reduce((text, part, index) => text + toText(values[index - 1]) + part));
