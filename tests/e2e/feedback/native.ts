import { initDesignSystem } from "@cofob/design-system-css";
import { countUndo, messages, openForeign, report, startTask } from "./task";

const dialog = (id: string, title: string, body: string) => `
  <button type="button" data-cf-dialog-trigger="${id}">Open ${title}</button>
  <dialog class="cf-dialog" id="${id}" aria-label="${title}">
    <button type="button" data-cf-dialog-close>Close ${title}</button>${body}
  </dialog>`;

const app = document.querySelector<HTMLElement>("#app")!;
app.innerHTML = `
  <button type="button" data-action="save">Save</button>
  <button type="button" data-action="notify">Notify</button>
  <button type="button" data-action="foreign">Open Foreign</button>
  ${dialog("settings", "Settings", `<button type="button" data-action="notify">Notify here</button>${dialog("confirm", "Confirm", "")}`)}
  <div data-cf-toast-viewport></div>`;

const { toast } = initDesignSystem().getToastController()!;
const actions: Record<string, () => void> = {
  save: () => report(toast.promise(startTask(), messages)),
  notify: () => toast({ title: "Note archived", duration: 0, action: { label: "Undo", onClick: countUndo } }),
  foreign: openForeign,
};
for (const button of app.querySelectorAll<HTMLElement>("[data-action]"))
  button.addEventListener("click", () => actions[button.dataset.action!]!());
app.dataset.ready = "true";
