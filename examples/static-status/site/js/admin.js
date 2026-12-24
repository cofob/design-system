import { createConfirm, createFormController } from "@cofob/design-system-css";
import { html } from "./html.js";
import { updateStates } from "./model.js";
import { startPage, toast } from "./page.js";
import { incidentCard } from "./render.js";
import { getOwnIncidents, isMonitorOn, setMonitor, setOwnIncidents } from "./source.js";

const { confirm } = createConfirm();
const form = document.querySelector("#incident-form");
const monitor = document.querySelector("#monitor");

const updateForm = ({ id }) =>
  html`<form class="cf-form cf-screen-only" id="update-${id}" data-incident="${id}">
    <div class="cf-field">
      <label class="cf-field__label" for="state-${id}">State</label>
      <span class="cf-select">
        <select id="state-${id}" name="state">
          ${Object.entries(updateStates).map(
            ([value, { label }]) => html`<option value="${value}">${label}</option>`,
          )}
        </select>
      </span>
    </div>
    <div class="cf-field">
      <label class="cf-field__label" for="text-${id}">Message</label>
      <textarea class="cf-textarea" id="text-${id}" name="text" rows="2" maxlength="400" required></textarea>
    </div>
    <div class="cf-inline" data-gap="sm">
      <button class="cf-button" type="submit" data-size="sm">Add update</button>
      <button class="cf-button" type="button" data-size="sm" data-variant="secondary" data-delete="${id}">
        Delete incident
      </button>
    </div>
  </form>`;

function own(view) {
  const incidents = getOwnIncidents();
  if (incidents.length === 0)
    return html`<p class="cf-text" data-tone="muted">None. A new incident is also on the start page.</p>`;
  return html`<div class="cf-stack" data-gap="xl">
    ${incidents.map(
      (incident) =>
        html`<div class="cf-stack">
          ${incidentCard(view, incident)}
          ${incident.resolvedAt ? deleteButton(incident) : updateForm(incident)}
        </div>`,
    )}
  </div>`;
}

const deleteButton = ({ id }) =>
  html`<div>
    <button class="cf-button" type="button" data-size="sm" data-variant="secondary" data-delete="${id}">
      Delete incident
    </button>
  </div>`;

const page = startPage({ regions: { own } });

function change(incidents) {
  setOwnIncidents(incidents);
  return page.reload();
}

createFormController(form);
form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const data = new FormData(form);
  const title = data.get("title").trim();
  const text = data.get("text").trim();
  const services = data.getAll("services");
  const errors = {
    ...(!title && { title: "Enter a title." }),
    ...(services.length === 0 && { services: "Select at least one service." }),
    ...(!text && { text: "Enter a message." }),
  };
  form.dataset.cfErrors = JSON.stringify(errors);
  if (Object.keys(errors).length > 0) return;
  const at = new Date().toISOString();
  await change([
    {
      id: crypto.randomUUID(),
      title,
      impact: data.get("impact"),
      services,
      startedAt: at,
      resolvedAt: null,
      updates: [{ at, state: "investigating", text }],
    },
    ...getOwnIncidents(),
  ]);
  form.reset();
  toast({ title: "Incident published", tone: "success" });
});

document.addEventListener("submit", async (event) => {
  const { incident: id } = event.target.dataset;
  if (!id) return;
  event.preventDefault();
  const data = new FormData(event.target);
  const update = { at: new Date().toISOString(), state: data.get("state"), text: data.get("text").trim() };
  event.target.reset();
  await change(
    getOwnIncidents().map((incident) =>
      incident.id === id
        ? {
            ...incident,
            updates: [...incident.updates, update],
            resolvedAt: update.state === "resolved" ? update.at : null,
          }
        : incident,
    ),
  );
  toast({ title: update.state === "resolved" ? "Incident resolved" : "Update added", tone: "success" });
});

document.addEventListener("click", async (event) => {
  const { delete: id } = event.target.closest("[data-delete]")?.dataset ?? {};
  if (!id) return;
  const { title } = getOwnIncidents().find((incident) => incident.id === id);
  const confirmed = await confirm({
    title: "Delete the incident?",
    description: `“${title}” disappears from all pages.`,
    confirmLabel: "Delete",
    tone: "danger",
  });
  if (!confirmed) return;
  await change(getOwnIncidents().filter((incident) => incident.id !== id));
  form.elements.title.focus();
});

monitor.checked = isMonitorOn();
monitor.addEventListener("change", () => {
  setMonitor(monitor.checked);
  void page.reload();
});
document.querySelector("#admin").hidden = false;
