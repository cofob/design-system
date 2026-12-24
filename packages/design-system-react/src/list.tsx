import { forwardRef } from "react";
import type { HTMLAttributes, ReactNode } from "react";
import { cx } from "./utils.js";
import type { DensityProps } from "./types.js";

export interface ListItem {
  id: string;
  title: ReactNode;
  description?: ReactNode;
  /** Icon or avatar before the title. */
  leading?: ReactNode;
  /** Value, badge, or buttons at the end of the row. */
  trailing?: ReactNode;
  /** Makes the row a link. The title is its name. */
  href?: string;
}

export interface ListProps extends Omit<HTMLAttributes<HTMLUListElement>, "children">, DensityProps {
  items: readonly ListItem[];
  variant?: "plain" | "divided" | "bordered";
}

const filled = (node: ReactNode) => node !== undefined && node !== null && node !== false && node !== "";

export const List = forwardRef<HTMLUListElement, ListProps>(function List(
  { items, variant = "divided", density, className, ...props },
  ref,
) {
  return (
    // Safari drops the list semantics of a list without markers.
    <ul
      ref={ref}
      role="list"
      className={cx("cf-list", className)}
      data-density={density}
      data-variant={variant}
      {...props}
    >
      {items.map((item) => (
        <li className="cf-list__item" key={item.id}>
          {filled(item.leading) ? <span className="cf-list__leading">{item.leading}</span> : null}
          <div className="cf-list__content">
            <div className="cf-list__title">
              {item.href === undefined ? (
                item.title
              ) : (
                <a className="cf-list__link" href={item.href}>
                  {item.title}
                </a>
              )}
            </div>
            {filled(item.description) ? <div className="cf-list__description">{item.description}</div> : null}
          </div>
          {filled(item.trailing) ? <div className="cf-list__trailing">{item.trailing}</div> : null}
        </li>
      ))}
    </ul>
  );
});
