import { useCallback, useEffect, useState } from "react";
import { caseColors, defaultConfiguration, type Configuration } from "./options";
import { fromQuery, toQuery } from "./url";

export type Change = (changes: Partial<Configuration>) => void;

/** Keeps the configuration in the address, so that a link or a reload shows the same keyboard. */
export function useConfiguration() {
  const [config, setConfig] = useState(defaultConfiguration);
  const [loaded, setLoaded] = useState(false);

  // The HTML file contains the default configuration, so the address is read after the first render.
  useEffect(() => {
    const read = () => setConfig(fromQuery(location.search));
    read();
    setLoaded(true);
    addEventListener("popstate", read);
    return () => removeEventListener("popstate", read);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    const query = toQuery(config);
    const url = `${location.pathname}${query && `?${query}`}${location.hash}`;
    const timer = setTimeout(() => history.replaceState(history.state, "", url), 200);
    return () => clearTimeout(timer);
  }, [config, loaded]);

  const change = useCallback<Change>((changes) => {
    setConfig((current) => {
      const next = { ...current, ...changes };
      const colors = caseColors[next.material];
      if (!colors.some(({ id }) => id === next.color)) next.color = colors[0].id;
      return next;
    });
  }, []);

  return { config, change };
}
