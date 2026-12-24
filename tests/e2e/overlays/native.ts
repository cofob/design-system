import { createToastController, initDesignSystem, type ToastInput } from "@cofob/design-system-css";

const dialog = (id: string, title: string, body: string) => `
  <dialog class="cf-dialog" id="${id}" aria-labelledby="${id}-title">
    <div class="cf-dialog__surface">
      <header class="cf-dialog__header">
        <h2 class="cf-dialog__title" id="${id}-title">${title}</h2>
        <button type="button" class="cf-dialog__close" data-cf-dialog-close aria-label="Close ${title}">×</button>
      </header>
      <div class="cf-dialog__body">${body}</div>
    </div>
  </dialog>`;
const menu = (id: string, label: string, items: string) => `
  <button type="button" data-cf-menu-trigger="${id}">${label}</button>
  <div class="cf-menu" id="${id}" popover="auto" role="menu" aria-label="${label}" data-cf-menu>${items}</div>`;
const popover = (id: string, label: string, body: string) => `
  <button type="button" data-cf-popover-trigger="${id}">${label}</button>
  <div class="cf-popover" id="${id}" popover="auto" data-cf-popover>${body}</div>`;
const item = (label: string, attributes = "") =>
  `<button type="button" class="cf-menu__item" role="menuitem" ${attributes}>${label}</button>`;

const app = document.querySelector<HTMLElement>("#app")!;
app.innerHTML = `
  <section>
    <button type="button" id="open-remotely">Open remotely</button>
    <button type="button" data-cf-dialog-trigger="outer">Open outer</button>
    ${dialog(
      "outer",
      "Outer",
      `<label>Name <input id="name" /></label>
       <input type="file" id="file" aria-label="File" />
       <button type="button" data-cf-dialog-trigger="inner">Open inner</button>
       ${menu("dialog-menu", "Dialog menu", item("One") + item("Two"))}
       ${popover("dialog-popover", "Dialog popover", "<button type='button'>Inside dialog popover</button>")}
       ${dialog("inner", "Inner", "<button type='button'>Inner action</button>")}`,
    )}
  </section>
  <section>
    ${menu(
      "page-menu",
      "Page menu",
      item("Alpha") +
        item("Rename", 'data-cf-dialog-trigger="rename-dialog"') +
        item("Delete") +
        item("Deploy") +
        item("Disabled", "disabled aria-disabled='true'") +
        item("Duplicate"),
    )}
    <button type="button">After menu</button>
    ${dialog("rename-dialog", "Rename", "<button type='button'>Save</button><input aria-label='New name' autofocus>")}
  </section>
  <section>
    ${popover("page-popover", "Page popover", "<button type='button'>Inside popover</button>")}
    <button type="button">Outside</button>
  </section>
  <section>
    ${popover("palette-popover", "Palette popover", "<button type='button' data-cf-command-palette-trigger='palette'>Open palette</button>")}
    <dialog class="cf-command-palette" id="palette" aria-label="Command palette" data-cf-command-palette>
      <div class="cf-command-palette__surface">
        <input class="cf-command-palette__input" role="combobox" aria-label="Search commands" />
        <div class="cf-command-palette__list" role="listbox" aria-label="Commands"><button type="button" class="cf-command-palette__item" role="option">Draft</button></div>
      </div>
    </dialog>
  </section>
  <section>
    <span class="cf-tooltip-root">
      <span class="cf-tooltip__trigger"><button type="button" data-cf-tooltip-trigger="tip">Hint</button></span>
      <span class="cf-tooltip" id="tip" role="tooltip" data-cf-tooltip>Hint text</span>
    </span>
  </section>
  <section id="manual-tabs"><div class="cf-tabs" data-cf-tabs>
    <div class="cf-tabs__list" role="tablist" aria-label="Fruit">
      <button type="button" class="cf-tabs__tab" role="tab" data-value="none" disabled>None</button>
      <button type="button" class="cf-tabs__tab" role="tab" data-value="apple">Apple</button>
      <button type="button" class="cf-tabs__tab" role="tab" data-value="pear">Pear</button>
      <button type="button" class="cf-tabs__tab" role="tab" data-value="fig">Fig</button>
    </div>
    <div class="cf-tabs__panel" role="tabpanel">None panel</div>
    <div class="cf-tabs__panel" role="tabpanel">Apple panel</div>
    <div class="cf-tabs__panel" role="tabpanel">Pear panel</div>
    <div class="cf-tabs__panel" role="tabpanel">Fig panel</div>
  </div></section>
  <section><div class="cf-accordion" data-cf-accordion>
    <details class="cf-accordion__item" data-value="a"><summary class="cf-accordion__trigger">First</summary>
      <div class="cf-accordion__content">
        <div class="cf-accordion" data-cf-accordion>
          <details class="cf-accordion__item" data-value="n1"><summary class="cf-accordion__trigger">Nested one</summary><div>Nested content</div></details>
          <details class="cf-accordion__item" data-value="n2"><summary class="cf-accordion__trigger">Nested two</summary><div>Nested content</div></details>
        </div>
      </div>
    </details>
    <details class="cf-accordion__item" data-value="b"><summary class="cf-accordion__trigger" aria-disabled="true" tabindex="-1">Locked</summary><div>Locked content</div></details>
    <details class="cf-accordion__item" data-value="c"><summary class="cf-accordion__trigger">Third</summary><div>Third content</div></details>
  </div></section>
  <section>
    <button type="button" class="cf-theme-toggle" data-cf-theme-toggle data-testid="toggle-one"></button>
    <button type="button" class="cf-theme-toggle" data-cf-theme-toggle data-testid="toggle-two"></button>
  </section>
  <button type="button" id="notify">Notify</button>
  <div class="cf-toast-viewport" data-position="bottom-right" id="toasts"></div>`;

initDesignSystem(document);
const toasts = createToastController(document.querySelector<HTMLElement>("#toasts")!);
const open = (id: string) => document.querySelector<HTMLElement>(`[data-cf-dialog-trigger="${id}"]`)?.click();

document.querySelector("#open-remotely")!.addEventListener("click", () => open("outer"));
document.querySelector("#notify")!.addEventListener("click", () => {
  const input: ToastInput = { id: "note", title: "Saved", duration: 800 };
  toasts.toast(input);
});
app.dataset.ready = "true";
