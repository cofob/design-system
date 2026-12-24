import { beforeNavigate, goto } from "$app/navigation";
import { useConfirm } from "@cofob/design-system-svelte";
import { enhanced } from "./enhanced.svelte";

const serialize = (form: HTMLFormElement) =>
  JSON.stringify(
    Array.from(new FormData(form), ([name, value]) => [name, value instanceof File ? value.name : value]),
  );

/** Asks before the user leaves a changed form: `<Form {@attach unsaved.attach}>`. */
export function trackUnsaved() {
  const ask = useConfirm();
  let form = $state<HTMLFormElement>();
  let saved = "";

  const reset = () => {
    if (form) saved = serialize(form);
  };

  $effect(() => {
    // The native controls are replaced at this moment, and the new ones can send other values.
    if (enhanced.current) reset();
  });

  beforeNavigate((navigation) => {
    if (!form || serialize(form) === saved) return;
    // A change of the query, for example another page of a list, keeps the form.
    if (navigation.to?.url.pathname === location.pathname) return;
    navigation.cancel();
    // The browser asks when the page itself closes.
    const target = navigation.to?.url;
    if (navigation.willUnload || !target) return;
    void ask({
      title: "Discard your changes?",
      description: "You changed this form and did not save it.",
      confirmLabel: "Discard",
      cancelLabel: "Keep editing",
      tone: "danger",
    }).then((discard) => {
      if (!discard) return;
      form = undefined;
      return goto(target);
    });
  });

  return {
    attach(node: HTMLFormElement) {
      form = node;
      return () => (form = undefined);
    },
    /** Call it when the server has the values. */
    reset,
  };
}
