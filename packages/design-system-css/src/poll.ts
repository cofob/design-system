import { addListener, createAttributeStore, createCleanup, queryAll } from "./internal/dom.js";
import { readLabels } from "./internal/chips.js";
import type { Controller, PollLabels, PollOptionModel } from "./types.js";

/** English texts of a poll. */
export const pollLabels: PollLabels = {
  vote: "Vote",
  change: "Change vote",
  closed: "Closed",
  votes: (count) => (count === 1 ? "1 vote" : `${count} votes`),
};

/** The votes with the vote of the person, and the part of each option in percent. */
export function getPollResults(
  options: readonly Pick<PollOptionModel, "id" | "votes">[],
  value: readonly string[],
): { total: number; shares: number[] } {
  const votes = options.map((option) => (option.votes ?? 0) + (value.includes(option.id) ? 1 : 0));
  const total = votes.reduce((sum, count) => sum + count, 0);
  return { total, shares: votes.map((count) => (total === 0 ? 0 : Math.round((count / total) * 100))) };
}

/**
 * Shows the results of an HTML poll after the submit event of its form. The button of the form opens the poll again. Listen
 * to `submit` to send the answer, or set `action`. `data-votes` on an option has the votes of the other people.
 */
export function createPollController(form: HTMLFormElement): Controller {
  const cleanup = createCleanup();
  const attributes = createAttributeStore();
  const options = queryAll<HTMLElement>(form, ".cf-poll__option");
  const button = form.querySelector<HTMLButtonElement>("[data-cf-poll-vote]");
  const status = form.querySelector<HTMLElement>(".cf-poll__status");
  const labels = readLabels(form, pollLabels);
  const input = (option: Element) => option.querySelector("input");
  const disabled = new Set(options.filter((option) => input(option)?.disabled));
  const isClosed = () => form.dataset.closed === "true";
  const isVoted = () => form.dataset.voted === "true";

  let timer: ReturnType<typeof setTimeout> | undefined;
  const render = () => {
    const shown = isClosed() || isVoted();
    const value = isVoted()
      ? options.flatMap((option, index) => (input(option)?.checked ? [String(index)] : []))
      : [];
    const { total, shares } = getPollResults(
      options.map((option, index) => ({ id: String(index), votes: Number(option.dataset.votes ?? 0) })),
      value,
    );
    options.forEach((option, index) => {
      attributes.remember(option, "style");
      option.style.setProperty("--cf-poll-share", `${shares[index]}%`);
      const control = input(option);
      if (control) attributes.set(control, "disabled", shown || disabled.has(option) ? "" : null);
      const share = option.querySelector(".cf-poll__share");
      if (share) share.textContent = shown ? `${shares[index]}%` : "";
    });
    if (status)
      status.textContent = [labels.votes(total), isClosed() ? labels.closed : ""].filter(Boolean).join(" · ");
    if (!button) return;
    const canVote = isVoted() || options.some((option) => input(option)?.checked);
    button.textContent = isVoted() ? labels.change : labels.vote;
    attributes.set(button, "data-variant", isVoted() ? "ghost" : "secondary");
    attributes.set(button, "aria-disabled", canVote ? null : "true");
    attributes.set(button, "hidden", isClosed() ? "" : null);
  };

  attributes.remember(form, "data-voted");
  for (const element of [
    button,
    status,
    ...options.map((option) => option.querySelector(".cf-poll__share")),
  ]) {
    if (!element) continue;
    const text = element.textContent;
    cleanup.add(() => (element.textContent = text));
  }
  cleanup.add(addListener(form, "change", render));
  // The browser resets the inputs after the event.
  let resetTimer: ReturnType<typeof setTimeout> | undefined;
  cleanup.add(addListener(form, "reset", () => (resetTimer = setTimeout(render))));
  cleanup.add(() => clearTimeout(resetTimer));
  cleanup.add(
    addListener(
      form,
      "submit",
      (event) => {
        const canVote = options.some((option) => input(option)?.checked);
        if (isVoted() || isClosed() || !canVote) {
          event.preventDefault();
          event.stopImmediatePropagation();
          if (isVoted() && !isClosed()) form.removeAttribute("data-voted");
          render();
          return;
        }
        // The page shows the results. A form with an action sends the answer to its page.
        if (!form.hasAttribute("action")) event.preventDefault();
        // The inputs become disabled after the listeners of the page have read the answer.
        timer = setTimeout(() => {
          form.dataset.voted = "true";
          render();
        });
      },
      true,
    ),
  );
  render();
  return {
    destroy() {
      clearTimeout(timer);
      cleanup.destroy();
      attributes.restore();
    },
  };
}
