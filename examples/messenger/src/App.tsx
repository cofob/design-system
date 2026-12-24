import {
  AppShell,
  Drawer,
  EmptyState,
  Splitter,
  useMediaQuery,
  useShortcuts,
  VisuallyHidden,
  type SplitterValue,
} from "@cofob/design-system-react";
import { useEffect, useState } from "react";
import { ChatList } from "./chats/ChatList";
import { Conversation } from "./conversation/Conversation";
import { people } from "./data/people";
import { Dialogs } from "./dialogs/Dialogs";
import { InfoPanel } from "./info/InfoPanel";
import { openPerson } from "./store/actions";
import { openChat, useRoute } from "./store/route";
import { getUnread, sortChats } from "./store/selectors";
import { startEvents } from "./store/simulation";
import { getState, saveNow, setState, useApp } from "./store/store";

function useUnreadTitle(): void {
  const count = useApp(({ chats, messages }) =>
    Object.values(chats).reduce(
      (sum, chat) => sum + (chat.muted || chat.archived ? 0 : getUnread(chat, messages[chat.id]).count),
      0,
    ),
  );
  useEffect(() => {
    document.title = count > 0 ? `(${count}) Messenger` : "Messenger";
  }, [count]);
}

/** On an iPhone, the keyboard covers the page. The page gets the height that remains. */
function useVisualHeight(): void {
  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return;
    const update = () => {
      // A zoomed page keeps its height.
      if (viewport.scale > 1.01) return;
      document.documentElement.style.setProperty("--messenger-height", `${viewport.height}px`);
      scrollTo(0, 0);
    };
    update();
    viewport.addEventListener("resize", update);
    return () => viewport.removeEventListener("resize", update);
  }, []);
}

function goToChat(current: string | null, step: number): void {
  const list = sortChats(getState()).filter(({ archived }) => !archived);
  const next = list[list.findIndex(({ id }) => id === current) + step];
  if (next) openChat(next.id);
}

export function App() {
  const route = useRoute();
  const twoColumns = useMediaQuery("(min-width: 45rem)");
  const threeColumns = useMediaQuery("(min-width: 75rem)");
  const lastChat = useApp((state) => state.lastChat);
  const current = route.chat ?? (twoColumns ? lastChat : null);
  const chat = useApp((state) => (current ? state.chats[current] : undefined));
  const [sizes, setSizes] = useState<SplitterValue>({});
  const [infoColumn, setInfoColumn] = useState(true);
  /** Chat of the open drawer. Another chat closes it. */
  const [drawerChat, setDrawerChat] = useState<string | null>(null);
  const infoDrawer = drawerChat !== null && drawerChat === current;
  useUnreadTitle();
  useVisualHeight();

  useEffect(() => {
    startEvents();
    addEventListener("pagehide", saveNow);
    // Only one sound plays at a time.
    const pauseOthers = ({ target }: Event) => {
      for (const media of document.querySelectorAll<HTMLMediaElement>("audio, .cf-video-player video"))
        if (media !== target) media.pause();
    };
    document.addEventListener("play", pauseOthers, true);
    return () => {
      removeEventListener("pagehide", saveNow);
      document.removeEventListener("play", pauseOthers, true);
    };
  }, []);
  useEffect(() => {
    if (route.chat && getState().chats[route.chat]) setState({ lastChat: route.chat });
    // The link of a contact.
    else if (route.chat && people[route.chat]) openPerson(route.chat);
  }, [route]);

  useShortcuts({
    "mod+k": () => {
      const field = document.querySelector<HTMLInputElement>("#search");
      field?.focus();
      return Boolean(field);
    },
    "alt+arrowdown": () => goToChat(current, 1),
    "alt+arrowup": () => goToChat(current, -1),
  });

  const list = <ChatList current={twoColumns ? current : null} />;
  const conversation = chat ? (
    <Conversation
      key={chat.id}
      chat={chat}
      back={!twoColumns}
      infoOpen={threeColumns ? infoColumn : infoDrawer}
      onInfo={() => (threeColumns ? setInfoColumn(!infoColumn) : setDrawerChat(current))}
    />
  ) : (
    <EmptyState title="No chat is open" />
  );

  return (
    <AppShell fullHeight className="messenger">
      <main>
        <VisuallyHidden as="h1">Messenger</VisuallyHidden>
        {twoColumns ? (
          <Splitter
            value={sizes}
            onValueChange={setSizes}
            panes={[
              {
                id: "list",
                label: "Width of the list",
                size: 384,
                min: 256,
                max: 512,
                content: list,
              },
              { id: "chat", min: 320, content: conversation },
              ...(threeColumns && infoColumn && chat
                ? [
                    {
                      id: "info",
                      label: "Width of the information",
                      size: 352,
                      min: 256,
                      max: 512,
                      content: <InfoPanel key={chat.id} chat={chat} onClose={() => setInfoColumn(false)} />,
                    },
                  ]
                : []),
            ]}
          />
        ) : chat ? (
          conversation
        ) : (
          list
        )}
      </main>
      {chat && !threeColumns && (
        <Drawer
          open={infoDrawer}
          onOpenChange={(open) => setDrawerChat(open ? current : null)}
          title="Information"
        >
          <InfoPanel key={chat.id} chat={chat} />
        </Drawer>
      )}
      <Dialogs />
    </AppShell>
  );
}
