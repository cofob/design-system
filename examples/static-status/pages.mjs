/** The complete HTML of each page. The parts that change come from site/js/render.js. */
import { formatDate, formatDateTime } from "@cofob/design-system-css";
import { html } from "./site/js/html.js";
import { getMonths, getServices, impacts } from "./site/js/model.js";
import { region } from "./site/js/render.js";

const logo =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Cpath d='M0 9h4l2-5 4 9 2-4h4' fill='none' stroke='%230284c7' stroke-width='2'/%3E%3C/svg%3E";

const link = (href, label, current) =>
  html`<li>
    <a class="cf-navbar__link" href="${href}" ${current && html`aria-current="page"`}>${label}</a>
  </li>`;

function document({ title, script, name, view, main }) {
  const { root } = view;
  return html`<!doctype html>
    <html lang="en">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>${title}</title>
        <link rel="icon" href="${logo}" />
        <link rel="alternate" type="application/rss+xml" title="Incidents" href="${root}feed.xml" />
        <!-- This script must block rendering. It sets the saved theme before the first paint. -->
        <script src="${root}theme.js"></script>
        <link rel="stylesheet" href="${root}design-system/index.css" />
        <link rel="stylesheet" href="${root}site.css" />
        <script type="importmap">
          { "imports": { "@cofob/design-system-css": "${root}design-system/index.js" } }
        </script>
        <script type="module" src="${root}js/${script}"></script>
      </head>
      <body
        class="cf-app-shell"
        data-width="wide"
        data-root="${root}"
        ${view.service && html`data-service="${view.service.id}"`}
      >
        <a class="cf-skip-link" href="#main-content">Skip to content</a>
        <nav class="cf-navbar" data-sticky="true" data-collapse-at="never" aria-label="Main navigation">
          <a class="cf-navbar__brand" href="${root}">Norrvik</a>
          <div class="cf-navbar__navigation">
            <ul class="cf-navbar__links">
              ${link(`${root}history/`, "History", name === "history")}
              ${link(`${root}admin/`, "Admin", name === "admin")}
            </ul>
            <div class="cf-navbar__actions">
              <button class="cf-theme-toggle" type="button" data-cf-theme-toggle>
                <span class="cf-theme-toggle__icon" aria-hidden="true" data-cf-theme-icon></span>
              </button>
            </div>
          </div>
        </nav>
        <main id="main-content" class="cf-container cf-stack page" data-gap="xl" tabindex="-1">${main}</main>
      </body>
    </html>`;
}

const heading = (text) => html`<h1 class="cf-heading" data-level="1" data-size="xl">${text}</h1>`;
const subheading = (text) => html`<h2 class="cf-heading" data-level="2" data-size="md">${text}</h2>`;

const breadcrumbs = (view, title) =>
  html`<nav class="cf-breadcrumbs" aria-label="Breadcrumb">
    <ol class="cf-breadcrumbs__list">
      <li class="cf-breadcrumbs__item"><a class="cf-breadcrumbs__link" href="${view.root}">Status</a></li>
      <li class="cf-breadcrumbs__item"><span aria-current="page">${title}</span></li>
    </ol>
  </nav>`;

/** The buttons need a script, so page.js shows them. */
const toolbar = (view, { subscribe = false } = {}) =>
  html`<div class="cf-inline toolbar" data-justify="between">
      <p class="cf-text" data-size="sm" data-tone="muted">
        Checked
        <time id="checked" datetime="${view.status.updatedAt}"
          >${formatDateTime(view.status.updatedAt, { timeZoneName: "short" })}</time
        >
      </p>
      <div class="cf-inline cf-screen-only" data-gap="sm" id="toolbar-buttons" hidden>
        <button class="cf-button" type="button" data-size="sm" data-variant="secondary" id="refresh">
          Refresh
        </button>
        <button class="cf-button" type="button" data-size="sm" data-variant="secondary" id="pause">
          Pause
        </button>
        ${
          subscribe &&
          html`<button class="cf-button" type="button" data-size="sm" data-cf-dialog-trigger="subscribe">
            Subscribe
          </button>`
        }
      </div>
    </div>
    <div id="stale" role="status"></div>`;

/** The form controller shows an error at the control with this name. */
const control = (name) => html`id="${name}" name="${name}"`;

const checkboxes = (view, legend) =>
  html`<fieldset class="cf-checkbox-group" name="services" style="--cf-checkbox-group-min-column: 11rem">
    <legend class="cf-checkbox-group__legend">${legend}</legend>
    <div class="cf-checkbox-group__options">
      ${getServices(view.status).map(
        ({ id, name }) =>
          html`<label class="cf-checkbox" data-size="md">
            <input type="checkbox" name="services" value="${id}" />
            <span class="cf-checkbox__control" aria-hidden="true"></span>
            <span class="cf-checkbox__content"><span class="cf-checkbox__label">${name}</span></span>
          </label>`,
      )}
    </div>
  </fieldset>`;

const subscribeDialog = (view) =>
  html`<dialog
    class="cf-dialog"
    id="subscribe"
    data-size="lg"
    aria-labelledby="subscribe-title"
    data-cf-dialog
  >
    <form class="cf-dialog__surface" id="subscribe-form" data-cf-form novalidate>
      <header class="cf-dialog__header">
        <h2 class="cf-dialog__title" id="subscribe-title">Subscribe</h2>
        <button class="cf-dialog__close" type="button" data-cf-dialog-close aria-label="Close dialog">
          <span aria-hidden="true">×</span>
        </button>
      </header>
      <div class="cf-dialog__body cf-stack">
        <fieldset class="cf-segmented-control" data-size="md">
          <legend class="cf-segmented-control__legend">Send messages to</legend>
          <div class="cf-segmented-control__options">
            <label class="cf-segmented-control__option">
              <input type="radio" name="channel" value="email" checked />
              <span class="cf-segmented-control__label">Email</span>
            </label>
            <label class="cf-segmented-control__option">
              <input type="radio" name="channel" value="webhook" />
              <span class="cf-segmented-control__label">Webhook</span>
            </label>
          </div>
        </fieldset>
        <div class="cf-field" data-channel="email">
          <label class="cf-field__label" for="email">Email</label>
          <span class="cf-input"><input ${control("email")} type="email" autocomplete="email" /></span>
        </div>
        <div class="cf-stack" data-channel="webhook" hidden>
          <div class="cf-field">
            <label class="cf-field__label" for="webhook">Address</label>
            <span class="cf-input"
              ><input ${control("webhook")} type="url" placeholder="https://example.com/status"
            /></span>
            <span class="cf-field__description">Each change is one POST request with JSON.</span>
          </div>
          <div>
            <button class="cf-button" type="button" data-variant="secondary" id="test-webhook">
              Send a test
            </button>
          </div>
          <div class="cf-stack" data-gap="sm" id="test-result"></div>
        </div>
        ${checkboxes(view, "Services")}
      </div>
      <footer class="cf-dialog__footer">
        <button class="cf-button" type="button" data-variant="secondary" data-cf-dialog-close>Cancel</button>
        <button class="cf-button" type="submit">Subscribe</button>
      </footer>
    </form>
  </dialog>`;

export const startPage = (view) =>
  document({
    title: "Norrvik status",
    script: "status.js",
    name: "start",
    view,
    main: html`<header class="cf-stack">
        ${heading("Status")} ${region("overall", view)} ${toolbar(view, { subscribe: true })}
      </header>
      ${region("current", view)}
      <div class="start">
        ${region("services", view)}
        <aside class="cf-stack" data-gap="xl">
          <section class="cf-stack">
            ${subheading("Planned maintenance")} ${region("maintenance", view)}
          </section>
          <section class="cf-stack">
            ${subheading("Past incidents")} ${region("recent", view)}
            <p class="cf-inline">
              <a class="cf-link" href="${view.root}history/">All incidents</a>
              <a class="cf-link" href="${view.root}feed.xml">RSS</a>
            </p>
          </section>
        </aside>
      </div>
      ${subscribeDialog(view)}`,
  });

export const servicePage = (view) =>
  document({
    title: `${view.service.name} - Norrvik status`,
    script: "status.js",
    name: "service",
    view,
    main: html`<header class="cf-stack" data-gap="sm">
        ${breadcrumbs(view, view.service.name)} ${heading(view.service.name)}
        <p class="cf-text" data-tone="muted">${view.service.description}</p>
        ${toolbar(view)}
      </header>
      <div
        class="cf-grid"
        data-columns="2"
        data-gap="xl"
        data-align="start"
        style="--cf-grid-min-column: 34rem"
      >
        ${region("serviceSummary", view)}
        <div class="cf-stack" data-gap="xl">
          <section class="cf-stack">${subheading("Incidents")} ${region("serviceIncidents", view)}</section>
          <section class="cf-stack">
            ${subheading("Planned maintenance")} ${region("maintenance", view)}
          </section>
        </div>
      </div>`,
  });

export const historyPage = (view) =>
  document({
    title: "Incidents - Norrvik status",
    script: "history.js",
    name: "history",
    view,
    main: html`<header class="cf-stack" data-gap="sm">
        ${breadcrumbs(view, "Incidents")} ${heading("Incidents")} ${toolbar(view)}
      </header>
      <div class="cf-split" data-sticky="true" style="--cf-split-side-width: 16rem">
        <div class="cf-split__side cf-screen-only" id="filters" hidden>
          <form class="cf-stack" role="search">
            <div class="cf-field" data-cf-search-field>
              <label class="cf-field__label" for="q">Search</label>
              <span class="cf-input cf-search-field">
                <span class="cf-input__leading"
                  ><span class="cf-search-field__icon" aria-hidden="true"></span
                ></span>
                <input
                  id="q"
                  name="q"
                  type="search"
                  placeholder=" "
                  enterkeyhint="search"
                  autocomplete="off"
                />
                <span class="cf-input__trailing">
                  <button
                    class="cf-input__action"
                    type="button"
                    aria-label="Clear"
                    data-cf-search-clear
                  ></button>
                </span>
              </span>
            </div>
            <div class="cf-field">
              <label class="cf-field__label" for="month">Month</label>
              <span class="cf-select">
                <select id="month" name="month">
                  <option value="">All months</option>
                  ${getMonths(view.status.incidents).map(
                    (month) =>
                      html`<option value="${month}">
                        ${formatDate(`${month}-01`, { month: "long", year: "numeric" })}
                      </option>`,
                  )}
                </select>
              </span>
            </div>
          </form>
        </div>
        <div class="cf-split__content">${region("history", view)}</div>
      </div>`,
  });

export const adminPage = (view) =>
  document({
    title: "Admin - Norrvik status",
    script: "admin.js",
    name: "admin",
    view,
    main: html`<header class="cf-stack" data-gap="sm">
        ${breadcrumbs(view, "Admin")} ${heading("Admin")}
        <p class="cf-text" data-tone="muted">
          This page changes the data in your browser only. Other visitors do not see it.
        </p>
        ${toolbar(view)}
      </header>
      <noscript>This page needs JavaScript.</noscript>
      <div
        class="cf-grid"
        data-columns="2"
        data-gap="xl"
        data-align="start"
        style="--cf-grid-min-column: 34rem"
        id="admin"
        hidden
      >
        <form class="cf-form" id="incident-form" data-cf-form novalidate>
          ${subheading("New incident")}
          <div class="cf-field">
            <label class="cf-field__label" for="title">Title</label>
            <span class="cf-input"><input ${control("title")} autocomplete="off" maxlength="80" /></span>
          </div>
          <div class="cf-field">
            <label class="cf-field__label" for="impact">Effect</label>
            <span class="cf-select">
              <select ${control("impact")}>
                ${Object.entries(impacts).map(([value, { label }]) => html`<option value="${value}">${label}</option>`)}
              </select>
            </span>
          </div>
          ${checkboxes(view, "Services")}
          <div class="cf-field">
            <label class="cf-field__label" for="text">First message</label>
            <textarea ${control("text")} class="cf-textarea" rows="3" maxlength="400"></textarea>
          </div>
          <div><button class="cf-button" type="submit">Publish</button></div>
        </form>
        <div class="cf-stack" data-gap="xl">
          <section class="cf-stack">
            ${subheading("Your incidents")}
            <div data-region="own"></div>
          </section>
          <section class="cf-stack">
            ${subheading("Monitor")}
            <label class="cf-switch">
              <input class="cf-switch__control" type="checkbox" role="switch" id="monitor" checked />
              <span class="cf-switch__track" aria-hidden="true"><span class="cf-switch__thumb"></span></span>
              <span class="cf-switch__content">
                <span class="cf-switch__label">Monitor runs</span>
                <span class="cf-switch__description">When it is off, the data on all pages is old.</span>
              </span>
            </label>
          </section>
        </div>
      </div>`,
  });
