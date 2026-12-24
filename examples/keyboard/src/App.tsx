import {
  AppShell,
  Container,
  Footer,
  Navbar,
  SkipLink,
  ThemeProvider,
  ThemeToggle,
  ToastProvider,
  ToastViewport,
  useToast,
} from "@cofob/design-system-react";
import { useState } from "react";
import { defaultConfiguration } from "./config/options";
import { useConfiguration } from "./config/useConfiguration";
import { OrderSection } from "./order/OrderSection";
import { useBasket } from "./order/useBasket";
import { Configurator } from "./sections/Configurator";
import { Dimensions } from "./sections/Dimensions";
import { Firmware } from "./sections/Firmware";
import { Intro } from "./sections/Intro";
import { Parts } from "./sections/Parts";
import { Pictures } from "./sections/Pictures";
import { Questions } from "./sections/Questions";
import { Repair } from "./sections/Repair";
import { Switches } from "./sections/Switches";
import { Stage } from "./stage/Stage";
import type { FocusId } from "./stage/poses";

const links = [
  { label: "Configure", href: "#configure" },
  { label: "Parts", href: "#parts" },
  { label: "Switches", href: "#switches" },
  { label: "Dimensions", href: "#dimensions" },
  { label: "Firmware", href: "#firmware" },
  { label: "Order", href: "#order" },
  { label: "Repair", href: "#repair" },
];

export function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <Page />
        <ToastViewport />
      </ToastProvider>
    </ThemeProvider>
  );
}

function Page() {
  const { toast } = useToast();
  const { config, change } = useConfiguration();
  const [focus, setFocus] = useState<FocusId>();
  const basket = useBasket(config);

  function reset() {
    const before = config;
    change(defaultConfiguration);
    toast({
      title: "Configuration reset",
      action: { label: "Undo", onClick: () => change(before) },
    });
  }

  return (
    <AppShell width="wide">
      <SkipLink />
      <Navbar
        sticky
        collapseAt="tablet"
        brand="Skerry"
        homeHref={import.meta.env.BASE_URL}
        links={links}
        actions={<ThemeToggle />}
      />
      <main id="main-content" tabIndex={-1}>
        <div className="tour">
          <div className="tour__stage">
            <Stage config={config} focus={focus} />
          </div>
          <div className="tour__chapters">
            <Intro config={config} />
            <Configurator config={config} change={change} onFocusChange={setFocus} onReset={reset} />
            <Parts config={config} />
          </div>
        </div>
        <Container>
          <Switches value={config.switch} change={change} />
          <Dimensions config={config} />
          <Pictures config={config} />
          <Firmware config={config} />
          <OrderSection config={config} basket={basket} />
          <Repair basket={basket} />
          <Questions />
        </Container>
      </main>
      <Footer
        brand="Skerry"
        description="Verkstedgata 14, 5003 Bergen, Norway. Visits on Thursdays from 14:00 to 18:00."
        groups={[
          { title: "Keyboard", links: links.slice(0, 5) },
          { title: "Service", links: [...links.slice(5), { label: "Questions", href: "#questions" }] },
        ]}
        legal="This is an example of the cofob design system. The workshop does not exist."
      />
    </AppShell>
  );
}
