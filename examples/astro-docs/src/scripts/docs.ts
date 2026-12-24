import { createTabsSync, initDesignSystem } from "@cofob/design-system-css";
import { startFeedback } from "./feedback";
import { startSearch } from "./search";
import { startVersions } from "./versions";

// The search palette adds its results itself, so it starts before the other components.
startSearch();
startVersions();
startFeedback();
initDesignSystem();

// Without a choice, the tabs start with the system of the visitor.
const system = /win/i.test(navigator.platform)
  ? "Windows"
  : /mac|iphone|ipad/i.test(navigator.platform)
    ? "macOS"
    : undefined;
const tabs = createTabsSync("os", () => {});
if (system && !tabs.get()) tabs.set(system);

// Only pages with a recording load the player.
if (document.querySelector("[data-recording]")) void import("./recordings");
