import { read, write } from "./storage";

/** This example has no server, so the answer stays in the browser. Send it to your server in `save`. */
export function startFeedback() {
  const form = document.querySelector<HTMLFormElement>("#feedback");
  if (!form) return;
  const details = form.querySelector<HTMLElement>("[data-details]")!;
  const text = form.querySelector<HTMLTextAreaElement>("textarea")!;
  const status = form.querySelector("[role=status]")!;
  const key = `relay-docs-feedback-${form.dataset.path}`;

  const save = (answer: string, message: string) => {
    write(key, JSON.stringify({ answer, text: text.value.trim() }));
    status.textContent = message;
  };

  const saved = JSON.parse(read(key) ?? "null") as { answer: string; text: string } | null;
  if (saved) {
    form.querySelector<HTMLInputElement>(`[value="${saved.answer}"]`)!.checked = true;
    text.value = saved.text;
    details.hidden = saved.answer !== "no";
    status.textContent = "Your answer is saved in this browser.";
  }

  form.addEventListener("change", (event) => {
    const { name, value } = event.target as HTMLInputElement;
    if (name !== "answer") return;
    details.hidden = value !== "no";
    save(value, "Answer saved in this browser.");
  });
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (text.value.trim() === "") {
      form.dataset.cfErrors = JSON.stringify({ text: "Write what is missing." });
      return;
    }
    form.dataset.cfErrors = "{}";
    save("no", "Text saved in this browser.");
  });
}
