import { Link, Timeline } from "@cofob/design-system-react";

export function TimelineCustomExample() {
  return (
    <Timeline aria-label="Releases">
      <li className="cf-timeline__item" data-tone="accent">
        <span className="cf-timeline__marker" aria-hidden="true" />
        <div className="cf-timeline__content">
          <div className="cf-timeline__title">
            <h3>Version 2.0</h3>
          </div>
          <div className="cf-timeline__body">
            Adds a table component. <Link href="/releases/2.0/">Release notes</Link>
          </div>
        </div>
      </li>
      <li className="cf-timeline__item">
        <span className="cf-timeline__marker" aria-hidden="true" />
        <div className="cf-timeline__content">
          <div className="cf-timeline__title">
            <h3>Version 1.0</h3>
          </div>
        </div>
      </li>
    </Timeline>
  );
}
