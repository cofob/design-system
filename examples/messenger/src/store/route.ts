/** The address has the open chat and a message in it: `#ridge/r12`. So the back button of the browser works. */
import { useSyncExternalStore } from "react";

export interface Route {
  chat: string | null;
  message: string | null;
}

const listeners = new Set<() => void>();
/** An address from outside can have a "%" that is not a code. */
function decode(text: string): string {
  try {
    return decodeURIComponent(text);
  } catch {
    return text;
  }
}

const readRoute = (): Route => {
  const [chat = "", message = ""] = decode(location.hash.slice(1)).split("/");
  return { chat: chat || null, message: message || null };
};
let route = readRoute();

function update(): void {
  route = readRoute();
  for (const listener of listeners) listener();
}

addEventListener("popstate", update);
addEventListener("hashchange", update);

export const getRoute = () => route;
export const getHref = (chat: string, message?: string) =>
  `#${encodeURIComponent(chat)}${message ? `/${message}` : ""}`;

export function openChat(chat: string, message?: string): void {
  // A message of the open chat is not a new page.
  if (route.chat === chat) history.replaceState(history.state, "", getHref(chat, message));
  else history.pushState({ fromList: route.chat === null }, "", getHref(chat, message));
  update();
}

/** Goes to the list of chats, not to the chat before this one. */
export function closeChat(): void {
  if ((history.state as { fromList?: boolean } | null)?.fromList) history.back();
  else {
    history.pushState(null, "", location.pathname + location.search);
    update();
  }
}

export function useRoute(): Route {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => route,
  );
}
