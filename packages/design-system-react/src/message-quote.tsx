import { forwardRef } from "react";
import type { HTMLAttributes, ReactNode } from "react";
import type { DensityProps } from "./types.js";
import { cx } from "./utils.js";

export interface MessageQuoteProps
  extends Omit<HTMLAttributes<HTMLDivElement>, "children" | "onSelect">, DensityProps {
  /** Person who wrote the message, or a title such as "Pinned message". */
  author: string;
  /** Start of the message. It stays in one line. */
  children?: ReactNode;
  /** Small picture or icon before the text. */
  leading?: ReactNode;
  /** Makes the quote a link to the message. */
  href?: string;
  /** Makes the quote a button. */
  onSelect?: () => void;
  /** Adds a remove button. */
  onRemove?: () => void;
  removeLabel?: string;
}

/** Short view of another message. */
export const MessageQuote = forwardRef<HTMLDivElement, MessageQuoteProps>(function MessageQuote(
  {
    author,
    children,
    leading,
    href,
    onSelect,
    onRemove,
    removeLabel = "Remove quote",
    density,
    className,
    ...props
  },
  ref,
) {
  const content = (
    <>
      {leading ? <span className="cf-message-quote__leading">{leading}</span> : null}
      <span className="cf-message-quote__author">{author}</span>{" "}
      <span className="cf-message-quote__text">{children}</span>
    </>
  );
  return (
    <div {...props} ref={ref} className={cx("cf-message-quote", className)} data-density={density}>
      {href !== undefined ? (
        <a className="cf-message-quote__content" href={href}>
          {content}
        </a>
      ) : onSelect ? (
        <button type="button" className="cf-message-quote__content" onClick={() => onSelect()}>
          {content}
        </button>
      ) : (
        <div className="cf-message-quote__content">{content}</div>
      )}
      {onRemove ? (
        <button
          type="button"
          className="cf-icon-button"
          data-variant="ghost"
          data-size="sm"
          aria-label={removeLabel}
          title={removeLabel}
          onClick={() => onRemove()}
        >
          <span className="cf-message-quote__remove-icon" aria-hidden="true" />
        </button>
      ) : null}
    </div>
  );
});
