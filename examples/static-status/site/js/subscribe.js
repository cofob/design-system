import {
  createCopyController,
  createDialogController,
  createFormController,
  createTabsController,
} from "@cofob/design-system-css";
import { html } from "./html.js";
import { toast } from "./page.js";

const isEmail = (value) => /^\S+@\S+\.\S+$/.test(value);
const isAddress = (value) => URL.canParse(value) && new URL(value).protocol === "https:";

const wait = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));

/** A real page asks its server to send the test. This one shows a sample and sends nothing. */
async function testWebhook(address, services) {
  await wait(600);
  const { host, pathname } = new URL(address);
  const body = {
    event: "test",
    incident: { title: "Test message", impact: "degraded", services },
    sentAt: new Date().toISOString(),
  };
  return [
    {
      name: "Request",
      code: `POST ${pathname} HTTP/1.1\nHost: ${host}\nContent-Type: application/json\n\n${JSON.stringify(body, null, 2)}`,
    },
    { name: "Response", code: 'HTTP/1.1 200 OK\nContent-Type: application/json\n\n{ "received": true }' },
  ];
}

const codeBlock = (files) =>
  html`<p class="cf-text" data-size="sm" data-tone="muted">Sample. This page does not send a request.</p>
    <div class="cf-code-block" data-copyable="true" data-cf-copy-scope>
      <div class="cf-code-block__toolbar">
        <div class="cf-code-block__files" role="tablist" aria-label="Test">
          ${files.map(({ name }) => html`<button class="cf-code-block__file" type="button" role="tab">${name}</button>`)}
        </div>
        <button
          class="cf-code-copy"
          type="button"
          data-cf-copy-button
          data-copy-label="Copy"
          data-copied-label="Copied"
          data-copy-error-label="Try again"
        >
          <span data-cf-copy-label>Copy</span>
        </button>
      </div>
      ${files.map(({ code }) => html`<pre class="cf-code-block__pre" role="tabpanel" tabindex="0"><code data-cf-copy-source>${code}</code></pre>`)}
      <span class="cf-visually-hidden" aria-live="polite" data-cf-copy-status></span>
    </div>`;

export function startSubscribeDialog(dialog) {
  const form = dialog.querySelector("form");
  const testButton = form.querySelector("#test-webhook");
  const result = form.querySelector("#test-result");
  const { email, webhook } = form.elements;
  let resultControllers = [];

  const clearResult = () => {
    for (const controller of resultControllers) controller.destroy();
    resultControllers = [];
    result.replaceChildren();
  };
  const showErrors = (errors) => {
    form.dataset.cfErrors = JSON.stringify(errors);
    return Object.keys(errors).length > 0;
  };
  const checkWebhook = () =>
    isAddress(webhook.value) ? {} : { webhook: "Enter an address that starts with https://." };

  const { close } = createDialogController(dialog, {
    onOpenChange(open) {
      if (open) return;
      clearResult();
      form.reset();
      showErrors({});
    },
  });
  createFormController(form);

  const showChannel = () => {
    for (const part of form.querySelectorAll("[data-channel]"))
      part.hidden = part.dataset.channel !== form.elements.channel.value;
  };
  form.addEventListener("change", showChannel);
  // The reset event comes before the values change.
  form.addEventListener("reset", () => queueMicrotask(showChannel));

  testButton.addEventListener("click", async () => {
    if (showErrors(checkWebhook())) return webhook.focus();
    clearResult();
    testButton.setAttribute("aria-busy", "true");
    const files = await testWebhook(webhook.value, new FormData(form).getAll("services"));
    testButton.removeAttribute("aria-busy");
    if (!dialog.open) return;
    result.innerHTML = codeBlock(files);
    const block = result.querySelector(".cf-code-block");
    resultControllers = [createTabsController(block), createCopyController(block)];
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const byEmail = form.elements.channel.value === "email";
    const errors = byEmail
      ? isEmail(email.value)
        ? {}
        : { email: "Enter an email address, for example name@example.com." }
      : checkWebhook();
    if (!new FormData(form).has("services")) errors.services = "Select at least one service.";
    if (showErrors(errors)) return;
    // Send the values to your server here.
    const target = byEmail ? email.value : new URL(webhook.value).host;
    close();
    toast({ title: "Subscribed", description: `Messages go to ${target}.`, tone: "success" });
  });
}
