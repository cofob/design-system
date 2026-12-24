/** The behavior of all pages: controllers, current data, and the toolbar. */
import {
  createAccordionController,
  createLineChartController,
  createPolling,
  createRelativeTimeController,
  createToastController,
  createUptimeBarController,
  initDesignSystem,
  watchRelativeTime,
} from "@cofob/design-system-css";
import { html } from "./html.js";
import { getServices } from "./model.js";
import { formatTime, regions as sharedRegions } from "./render.js";
import { loadStatus, onOwnChange } from "./source.js";

const INTERVAL = 30_000;
const OLD_AFTER = 120_000;

const { root, service: serviceId } = document.body.dataset;
const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;

const viewport = document.createElement("div");
document.body.append(viewport);
export const { toast } = createToastController(viewport);

const controllers = {
  "[data-cf-line-chart]": createLineChartController,
  "[data-cf-accordion]": createAccordionController,
  "[data-cf-relative-time]": createRelativeTimeController,
  "[data-cf-uptime-bar]": createUptimeBarController,
};

/**
 * Connects the controllers of one region and returns the cleanup. `initDesignSystem(element)` also creates a
 * theme controller each time, and a page needs only one.
 */
function connect(element) {
  const connected = Object.entries(controllers).flatMap(([selector, create]) =>
    Array.from(element.querySelectorAll(selector), (target) => create(target)),
  );
  return () => connected.forEach((controller) => controller.destroy());
}

/** Finds the element also after a change of the HTML. A chart sets a new ID each time. */
function getSelector(active) {
  if (active.closest("[data-cf-line-chart]")) return "[data-cf-line-chart] input";
  return active.id
    ? `#${CSS.escape(active.id)}`
    : `[href="${CSS.escape(active.getAttribute("href") ?? "")}"]`;
}

/**
 * Writes a part of the page only when its HTML changed. It keeps the focus, the value of a slider, the open
 * incidents, and the forms that have an ID.
 */
function createRegion(element, render) {
  let disconnect = connect(element);
  let written;
  return (view) => {
    const next = String(render(view));
    if (next === written) return;
    written = next;
    const active = element.contains(document.activeElement) ? document.activeElement : null;
    const selector = active && getSelector(active);
    // Without the focus, a chart goes back to its last value.
    const value = active?.value;
    const open = Array.from(element.querySelectorAll("details[open]"), ({ id }) => id);
    const forms = element.querySelectorAll("form[id]");
    disconnect();
    element.innerHTML = next;
    for (const id of open) element.querySelector(`#${CSS.escape(id)}`)?.setAttribute("open", "");
    for (const form of forms) element.querySelector(`#${CSS.escape(form.id)}`)?.replaceWith(form);
    disconnect = connect(element);
    const target = active?.isConnected ? active : selector && element.querySelector(selector);
    if (!target) return;
    target.focus({ preventScroll: true });
    if (target.type !== "range") return;
    target.value = value;
    target.dispatchEvent(new Event("input", { bubbles: true }));
  };
}

function createToolbar() {
  const checked = document.querySelector("#checked");
  const message = document.querySelector("#stale");
  let relativeTime;
  let stopWatching = () => {};

  const showMessage = (text) => {
    const next = text
      ? String(
          html`<div class="cf-alert" data-tone="warning">
            <div class="cf-alert__content"><p class="cf-alert__title">${text}</p></div>
          </div>`,
        )
      : "";
    if (message.innerHTML !== next) message.innerHTML = next;
  };

  return {
    show({ updatedAt }, error) {
      relativeTime?.destroy();
      checked.dateTime = updatedAt;
      checked.dataset.cfTimeZone = timeZone;
      relativeTime = createRelativeTimeController(checked);
      stopWatching();
      const at = formatTime(updatedAt, { timeZone });
      stopWatching = watchRelativeTime(updatedAt, (now) => {
        if (error) showMessage(`No connection to the monitor. The data is from ${at}.`);
        else showMessage(now - Date.parse(updatedAt) > OLD_AFTER && `The data is old. It is from ${at}.`);
      });
    },
  };
}

/**
 * Starts the page. `regions` adds or replaces functions of render.js, and `getView` adds values to the view.
 * The result has `render` for a change of the view and `reload` for a change of the data.
 */
export function startPage({ regions = {}, getView = () => ({}) } = {}) {
  initDesignSystem(document.querySelector(".cf-navbar"));
  const toolbar = createToolbar();
  const all = { ...sharedRegions, ...regions };
  const writers = Array.from(document.querySelectorAll("[data-region]"), (element) =>
    createRegion(element, all[element.dataset.region]),
  );
  let status;

  const render = () => {
    if (!status) return;
    const service = getServices(status).find(({ id }) => id === serviceId);
    const view = { status, service, root, timeZone, now: Date.now(), ...getView(status) };
    for (const write of writers) write(view);
  };
  const createUpdates = () =>
    createPolling((signal) => loadStatus(root, signal), {
      interval: INTERVAL,
      onData(value) {
        status = value;
        toolbar.show(status);
        render();
      },
      onError(error) {
        if (status) toolbar.show(status, error);
      },
    });

  const updates = createUpdates();
  let paused = false;
  const pause = document.querySelector("#pause");
  pause.addEventListener("click", () => {
    paused = !paused;
    updates.setEnabled(!paused);
    pause.textContent = paused ? "Continue" : "Pause";
  });

  const reload = async () => {
    if (!paused) return updates.refresh();
    status = await loadStatus(root);
    toolbar.show(status);
    render();
  };
  const refresh = document.querySelector("#refresh");
  refresh.addEventListener("click", async () => {
    refresh.setAttribute("aria-busy", "true");
    await reload().catch((error) => status && toolbar.show(status, error));
    refresh.removeAttribute("aria-busy");
  });
  document.querySelector("#toolbar-buttons").hidden = false;
  onOwnChange(reload);

  return { render, reload };
}
