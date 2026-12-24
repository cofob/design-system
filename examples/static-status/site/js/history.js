import { createSearchFieldController } from "@cofob/design-system-css";
import { startPage } from "./page.js";
import { PAGE_SIZE } from "./render.js";

const side = document.querySelector("#filters");
const form = side.querySelector("form");
const { q, month } = form.elements;

/** The address holds the filters, so a link shows the same list. */
function readAddress() {
  const search = new URLSearchParams(location.search);
  return {
    month: search.get("month") ?? "",
    query: search.get("q") ?? "",
    page: Number(search.get("page")) || 1,
  };
}

/** An address such as `#slow-chart-downloads` shows the page of the list with this incident. */
function getFilters({ incidents }) {
  const index = incidents.findIndex(({ id }) => id === location.hash.slice(1));
  return index < 0 ? readAddress() : { month: "", query: "", page: Math.floor(index / PAGE_SIZE) + 1 };
}

function fillForm() {
  const filters = readAddress();
  q.value = filters.query;
  month.value = filters.month;
}

const page = startPage({ getView: (status) => ({ filters: getFilters(status) }) });

const show = (address, { replace = false } = {}) => {
  history[replace ? "replaceState" : "pushState"](null, "", address);
  page.render();
};

form.addEventListener("input", () => {
  const search = new URLSearchParams();
  if (month.value) search.set("month", month.value);
  if (q.value.trim()) search.set("q", q.value.trim());
  show(search.size ? `?${search}` : location.pathname, { replace: true });
});
form.addEventListener("submit", (event) => event.preventDefault());

document.addEventListener("click", (event) => {
  const link = event.target.closest("a[data-filter-link]");
  if (!link || event.ctrlKey || event.metaKey || event.shiftKey) return;
  event.preventDefault();
  show(link.href);
  fillForm();
  document.querySelector("h1").scrollIntoView();
});
addEventListener("popstate", () => {
  fillForm();
  page.render();
});

fillForm();
createSearchFieldController(form.querySelector("[data-cf-search-field]"));
side.hidden = false;

await page.reload();
if (location.hash) {
  const incident = document.getElementById(location.hash.slice(1));
  incident?.setAttribute("open", "");
  incident?.scrollIntoView();
}
