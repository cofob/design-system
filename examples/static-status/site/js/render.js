/**
 * One function for each part of a page. build.mjs writes the parts into the files, and status.js writes them
 * again when the data changes. `view` has:
 * - `status`: the data
 * - `now`: the time in milliseconds
 * - `root`: the relative path to the start page
 * - `timeZone`: the zone of all times
 * - `service`, `filters`: the values of one page
 */
import {
  formatDate,
  formatDateTime,
  formatDuration,
  formatNumber,
  formatRelativeTime,
  getPagination,
  getSparklinePaths,
  getUptimePeriodText,
  splitHighlight,
} from "@cofob/design-system-css";
import { html } from "./html.js";
import {
  filterIncidents,
  getActive,
  getDays,
  getImpact,
  getIncidentsOf,
  getLength,
  getMaintenance,
  getServices,
  getUptime,
  impacts,
  updateStates,
} from "./model.js";

/** A region is an element with `data-region`. build.mjs fills it, and page.js fills it again. */
export const region = (name, view) => html`<div data-region="${name}">${regions[name](view)}</div>`;

export const PAGE_SIZE = 8;
const HOUR = 3_600_000;

export const formatTime = (value, { timeZone }) =>
  formatDateTime(value, {
    timeZone,
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZoneName: "short",
  });

const time = (value, view) => html`<time datetime="${value}">${formatTime(value, view)}</time>`;

const relativeTime = (value, view) =>
  html`<time
    class="cf-relative-time"
    datetime="${value}"
    data-cf-relative-time
    data-cf-time-zone="${view.timeZone}"
    >${formatRelativeTime(value, { now: view.now })}</time
  >`;

const badge = (tone, label) => html`<span class="cf-badge" data-tone="${tone}">${label}</span>`;

const impactBadge = (impact) => badge(impacts[impact].tone, impacts[impact].label);

const serviceState = (view, id) => {
  const impact = getImpact(view.status, id);
  return html`<span class="cf-status-indicator" data-tone="${impact ? impacts[impact].tone : "success"}"
    >${impact ? impacts[impact].label : "Operational"}</span
  >`;
};

const serviceNames = (view, ids) =>
  getServices(view.status)
    .filter(({ id }) => ids.includes(id))
    .map(({ name }) => name)
    .join(", ");

const emptyText = (text) => html`<p class="cf-text" data-tone="muted">${text}</p>`;

function sparkline(service, label) {
  const { line, area } = getSparklinePaths(service.responseTimes, { min: 0 });
  return html`<svg
    class="cf-sparkline"
    data-tone="accent"
    viewBox="0 0 100 32"
    preserveAspectRatio="none"
    role="img"
    aria-label="${label}"
  >
    <path class="cf-sparkline__area" d="${area}" />
    <path class="cf-sparkline__line" d="${line}" />
  </svg>`;
}

function uptimeBar(view, service, label) {
  const days = getDays(view.status, service.id, view.now);
  const periods = days.map(({ start, impact, affected }) => ({
    tone: impact ? impacts[impact].tone : "success",
    text: getUptimePeriodText({
      label: formatDate(start, { day: "numeric", month: "long" }),
      status: impact ? impacts[impact].label : "No incident",
      ...(affected ? { description: formatDuration(affected, { unitDisplay: "long" }) } : {}),
    }),
  }));
  const affectedDays = days.filter(({ impact }) => impact).length;
  const id = `uptime-${service.id}`;
  return html`<div class="cf-uptime-bar" data-cf-uptime-bar>
    <div class="cf-uptime-bar__header">
      <label class="cf-uptime-bar__label" for="${id}">${label}</label>
      <span class="cf-uptime-bar__value"
        >${formatNumber(getUptime(days), { style: "percent", minimumFractionDigits: 2 })}</span
      >
    </div>
    <div class="cf-uptime-bar__track">
      <input
        class="cf-uptime-bar__input"
        id="${id}"
        type="range"
        min="0"
        max="${days.length - 1}"
        value="${days.length - 1}"
        aria-valuetext="${periods.at(-1).text}"
        aria-describedby="${id}-summary"
      />
      <div class="cf-uptime-bar__periods" aria-hidden="true">
        ${periods.map(
          ({ tone, text }) =>
            html`<span
              class="cf-uptime-bar__period"
              data-tone="${tone}"
              data-cf-uptime-period="${text}"
            ></span>`,
        )}
      </div>
    </div>
    <div class="cf-uptime-bar__details">
      <span class="cf-uptime-bar__summary" id="${id}-summary"
        >${affectedDays === 0 ? "No incidents" : `Incidents on ${affectedDays} ${affectedDays === 1 ? "day" : "days"}`}</span
      >
      <span class="cf-uptime-bar__detail" data-cf-uptime-detail aria-hidden="true"></span>
    </div>
  </div>`;
}

const timeline = (view, incident) =>
  html`<ol class="cf-timeline">
    ${incident.updates.toReversed().map(
      ({ at, state, text }) =>
        html`<li class="cf-timeline__item" data-tone="${updateStates[state].tone}">
          <span class="cf-timeline__marker" aria-hidden="true"></span>
          <div class="cf-timeline__content">
            <span class="cf-timeline__time">${time(at, view)}</span>
            <div class="cf-timeline__title">${updateStates[state].label}</div>
            <div class="cf-timeline__body">${text}</div>
          </div>
        </li>`,
    )}
  </ol>`;

function overall(view) {
  const active = getActive(view.status);
  const affected = new Set(active.flatMap(({ services }) => services)).size;
  const total = getServices(view.status).length;
  const major = active.some(({ impact }) => impact === "major");
  const title =
    affected === 0
      ? "All services are operational"
      : `${affected} of ${total} services ${affected === 1 ? "has" : "have"} a problem`;
  return html`<div
    class="cf-alert"
    data-tone="${affected === 0 ? "success" : major ? "danger" : "warning"}"
    role="status"
  >
    <div class="cf-alert__content"><p class="cf-alert__title">${title}</p></div>
  </div>`;
}

/** One incident with all its updates. */
export const incidentCard = (view, incident) =>
  html`<article class="cf-card" data-padding="lg">
    <div class="cf-stack" data-gap="lg">
      <div class="cf-stack" data-gap="xs">
        <div class="cf-inline" data-gap="sm">
          <h2 class="cf-heading" data-level="2" data-size="md">${incident.title}</h2>
          ${impactBadge(incident.impact)}
        </div>
        <p class="cf-text" data-size="sm" data-tone="muted">
          ${serviceNames(view, incident.services)}, started ${relativeTime(incident.startedAt, view)}
        </p>
      </div>
      ${timeline(view, incident)}
    </div>
  </article>`;

function current(view) {
  const active = getActive(view.status);
  if (active.length === 0) return html``;
  return html`<section class="cf-stack" data-gap="lg" aria-label="Current incidents">
    ${active.map((incident) => incidentCard(view, incident))}
  </section>`;
}

function services(view) {
  return html`<div class="cf-grid" data-gap="xl" style="--cf-grid-min-column: 28rem">
    ${view.status.groups.map(
      (group) =>
        html`<section class="cf-stack" data-gap="lg">
          <h2 class="cf-heading" data-level="2" data-size="md">${group.name}</h2>
          ${group.services.map(
            (service) =>
              html`<article class="cf-stack service" data-gap="sm">
                <div class="cf-inline" data-align="baseline" data-justify="between" data-gap="sm">
                  <h3 class="cf-heading" data-level="3" data-size="sm">
                    <a class="cf-link" href="${view.root}services/${service.id}/">${service.name}</a>
                  </h3>
                  ${serviceState(view, service.id)}
                </div>
                <div class="service__charts">
                  ${uptimeBar(view, service, "90 days")}
                  <div class="service__times">
                    <span class="cf-text service__time" data-size="sm" data-tone="muted"
                      >${formatNumber(service.responseTimes.at(-1))} ms</span
                    >
                    ${sparkline(service, `Response time of ${service.name}, 48 hours`)}
                    <span class="cf-text" data-size="sm" data-tone="muted">48 hours</span>
                  </div>
                </div>
              </article>`,
          )}
        </section>`,
    )}
  </div>`;
}

function maintenance(view) {
  const planned = getMaintenance(view.status, view.now, view.service?.id);
  if (planned.length === 0) return emptyText("Nothing is planned.");
  return html`<ul class="cf-list" role="list">
    ${planned.map(
      ({ title, text, services: ids, startsAt, endsAt }) =>
        html`<li class="cf-list__item">
          <div class="cf-list__content">
            <div class="cf-list__title">${title}</div>
            <div class="cf-list__description">
              ${time(startsAt, view)}, ${relativeTime(startsAt, view)}, for
              ${formatDuration(Date.parse(endsAt) - Date.parse(startsAt), { unitDisplay: "long" })}
            </div>
            <div class="cf-list__description">${serviceNames(view, ids)}. ${text}</div>
          </div>
        </li>`,
    )}
  </ul>`;
}

function recent(view) {
  const list = view.status.incidents.filter(({ resolvedAt }) => resolvedAt).slice(0, 6);
  return html`<ul class="cf-list" role="list">
    ${list.map(
      (incident) =>
        html`<li class="cf-list__item">
          <div class="cf-list__content">
            <div class="cf-list__title">
              <a class="cf-list__link" href="${view.root}history/#${incident.id}">${incident.title}</a>
            </div>
            <div class="cf-list__description">
              ${formatDate(incident.startedAt, { timeZone: view.timeZone })}, solved after
              ${formatDuration(getLength(incident, view.now), { unitDisplay: "long" })}
            </div>
          </div>
        </li>`,
    )}
  </ul>`;
}

const highlight = (text, query) =>
  splitHighlight(text, query ?? "").map(({ value: part, match }) =>
    match ? html`<mark>${part}</mark>` : part,
  );

const incidentItem = (view, incident) =>
  html`<details class="cf-accordion__item" id="${incident.id}">
    <summary class="cf-accordion__trigger">
      <span class="cf-stack" data-gap="xs">
        <span class="cf-inline" data-gap="sm">
          <span class="cf-highlight">${highlight(incident.title, view.filters?.query)}</span>
          ${impactBadge(incident.impact)}
        </span>
        <span class="cf-text incident__details" data-size="sm" data-tone="muted"
          >${serviceNames(view, incident.services)},
          ${formatDate(incident.startedAt, { timeZone: view.timeZone })},
          ${incident.resolvedAt ? "" : "not solved, "}${formatDuration(getLength(incident, view.now))}</span
        >
      </span>
      <span class="cf-accordion__icon" aria-hidden="true"></span>
    </summary>
    <div class="cf-accordion__content">${timeline(view, incident)}</div>
  </details>`;

const accordion = (view, incidents) =>
  html`<div class="cf-accordion" data-cf-accordion data-multiple="true">
    ${incidents.map((incident) => incidentItem(view, incident))}
  </div>`;

/** Without `filters` the list is complete, so the page needs no script. */
function history(view) {
  if (!view.filters) return accordion(view, view.status.incidents);
  const { month, query } = view.filters;
  const found = filterIncidents(view.status, view.filters);
  if (found.length === 0) {
    return html`<div class="cf-empty-state">
      <h2 class="cf-empty-state__title">No incidents found</h2>
      <p class="cf-empty-state__description">Use other words or another month.</p>
      <div class="cf-empty-state__action">
        <a class="cf-link" href="./" data-filter-link>Show all incidents</a>
      </div>
    </div>`;
  }
  const totalPages = Math.ceil(found.length / PAGE_SIZE);
  const page = Math.min(Math.max(1, view.filters.page), totalPages);
  const getHref = (number) => {
    const search = new URLSearchParams();
    if (month) search.set("month", month);
    if (query) search.set("q", query);
    if (number > 1) search.set("page", number);
    return search.size ? `?${search}` : "./";
  };
  return html`<div class="cf-stack" data-gap="lg">
    <p class="cf-text" data-size="sm" data-tone="muted" role="status">
      ${found.length} ${found.length === 1 ? "incident" : "incidents"}
    </p>
    ${accordion(view, found.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE))}
    ${totalPages > 1 && pagination(getPagination({ page, totalPages, getHref }), page)}
  </div>`;
}

function pagination({ items, previous, next }, page) {
  const step = ({ disabled, href }, label) =>
    disabled
      ? html`<button class="cf-pagination__link" type="button" disabled>${label}</button>`
      : html`<a class="cf-pagination__link" href="${href}" data-filter-link>${label}</a>`;
  return html`<nav class="cf-pagination" aria-label="Pages">
    ${step(previous, "Previous")}
    ${items.map(
      (item, index) =>
        html`${index > 0 && item.page - items[index - 1].page > 1 && html`<span class="cf-pagination__ellipsis" aria-hidden="true">…</span>`}<a
            class="cf-pagination__link"
            href="${item.href}"
            aria-label="Page ${item.page}"
            ${item.page === page && html`aria-current="page"`}
            data-filter-link
            >${item.page}</a
          >`,
    )}
    ${step(next, "Next")}
  </nav>`;
}

/** The browser draws the chart in place of the sparkline. */
function responseChart({ status, service, timeZone }, average) {
  const times = service.responseTimes;
  const lastHour = Math.floor(Date.parse(status.updatedAt) / HOUR) * HOUR;
  const label = "Response time, 48 hours";
  const chart = {
    label,
    xType: "time",
    // Times with 24 hours, as on the rest of the page.
    locale: "en-US-u-hc-h23",
    timeZone,
    formatY: { style: "unit", unit: "millisecond", maximumFractionDigits: 0 },
    series: [
      {
        label: service.name,
        area: true,
        points: times.map((y, index) => ({ x: lastHour - (times.length - 1 - index) * HOUR, y })),
      },
    ],
  };
  return html`<div class="cf-line-chart" data-cf-line-chart="${JSON.stringify(chart)}">
    <span class="cf-line-chart__label">${label}</span>
    ${sparkline(service, `Response time: ${formatNumber(average)} ms on average, ${formatNumber(times.at(-1))} ms now`)}
  </div>`;
}

function serviceSummary(view) {
  const { service } = view;
  const times = service.responseTimes;
  const average = Math.round(times.reduce((sum, value) => sum + value, 0) / times.length);
  const facts = [
    ["State", serviceState(view, service.id)],
    ["Response time now", `${formatNumber(times.at(-1))} ms`],
    ["Average, 48 hours", `${formatNumber(average)} ms`],
    ["Slowest, 48 hours", `${formatNumber(Math.max(...times))} ms`],
  ];
  return html`<div class="cf-stack" data-gap="xl">
    <dl class="cf-description-list" data-layout="stacked" style="--cf-description-list-min-column: 9rem">
      ${facts.map(
        ([term, value]) =>
          html`<div>
            <dt>${term}</dt>
            <dd>${value}</dd>
          </div>`,
      )}
    </dl>
    ${uptimeBar(view, service, "Time without an outage, 90 days")} ${responseChart(view, average)}
  </div>`;
}

function serviceIncidents(view) {
  const incidents = getIncidentsOf(view.status, view.service.id);
  return incidents.length ? accordion(view, incidents) : emptyText("This service had no incidents.");
}

export const regions = {
  overall,
  current,
  services,
  maintenance,
  recent,
  history,
  serviceSummary,
  serviceIncidents,
};
