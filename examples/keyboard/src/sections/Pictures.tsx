import { Figure, Grid, Lightbox, Section, Skeleton, useTheme } from "@cofob/design-system-react";
import { useEffect, useRef, useState } from "react";
import { describe } from "../config/describe";
import type { Configuration } from "../config/options";
import { drawPictures, pictures } from "../stage/pictures";

const WAIT_AFTER_CHANGE = 600;

/** Pictures of the selected keyboard. The browser draws them when the section is near the viewport. */
export function Pictures({ config }: { config: Configuration }) {
  const { resolvedTheme } = useTheme();
  const sectionRef = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  const [urls, setUrls] = useState<string[] | "unavailable">();

  useEffect(() => {
    // After a fast scroll there is more than one entry. The last one is the newest.
    const observer = new IntersectionObserver((entries) => setNear(entries.at(-1)!.isIntersecting), {
      rootMargin: "50%",
    });
    observer.observe(sectionRef.current!);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!near) return;
    let active = true;
    const timer = setTimeout(async () => {
      const result = await drawPictures(config, resolvedTheme === "dark").catch(() => "unavailable" as const);
      if (active) setUrls(result);
    }, WAIT_AFTER_CHANGE);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [near, config, resolvedTheme]);

  useEffect(
    () => () => {
      if (Array.isArray(urls)) for (const url of urls) URL.revokeObjectURL(url);
    },
    [urls],
  );

  if (urls === "unavailable") return null;
  return (
    <div ref={sectionRef}>
      <Section id="pictures" title="Pictures of your configuration" spacing="lg">
        <Lightbox label="Pictures of your configuration">
          <Grid columns={2} minColumnWidth="18rem">
            {pictures.map(({ id, caption }, index) => (
              <Figure key={id} caption={caption}>
                {urls ? (
                  <a href={urls[index]}>
                    <img
                      src={urls[index]}
                      width={1620}
                      height={1080}
                      alt={`${caption}: ${describe(config)}`}
                    />
                  </a>
                ) : (
                  <Skeleton width="100%" height="auto" style={{ aspectRatio: "3 / 2" }} />
                )}
              </Figure>
            ))}
          </Grid>
        </Lightbox>
      </Section>
    </div>
  );
}
