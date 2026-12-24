import { forwardRef } from "react";
import type { HTMLAttributes } from "react";
import { attachmentLabels, formatBytes, getFileExtension } from "@cofob/design-system-css";
import type { Attachment, AttachmentLabels, DensityProps } from "./types.js";
import { cx } from "./utils.js";

export interface AttachmentListProps
  extends Omit<HTMLAttributes<HTMLUListElement>, "children">, DensityProps {
  items: readonly Attachment[];
  /** Accessible name of the list. */
  label?: string;
  /** Adds a remove button to each file. */
  onRemove?: (id: string) => void;
  /** Adds a retry button to each file with an error. */
  onRetry?: (id: string) => void;
  labels?: Partial<AttachmentLabels>;
}

/** Files of a message, before or after it is sent. */
export const AttachmentList = forwardRef<HTMLUListElement, AttachmentListProps>(function AttachmentList(
  { items, label = "Attachments", onRemove, onRetry, labels, density, className, ...props },
  ref,
) {
  const texts = { ...attachmentLabels, ...labels };
  return (
    <ul
      ref={ref}
      role="list"
      aria-label={label}
      className={cx("cf-attachment-list", className)}
      data-density={density}
      {...props}
    >
      {items.map(({ id, name, size, thumbnail, href, progress, error }) => (
        <li className="cf-attachment-list__item" key={id} data-invalid={error ? true : undefined}>
          {thumbnail ? (
            <img className="cf-attachment-list__thumbnail" src={thumbnail} alt="" />
          ) : (
            <span className="cf-attachment-list__icon" aria-hidden="true">
              {getFileExtension(name)}
            </span>
          )}
          <span className="cf-attachment-list__content">
            {href === undefined ? (
              <span className="cf-attachment-list__name" title={name}>
                {name}
              </span>
            ) : (
              <a className="cf-attachment-list__name" href={href} download={name} title={name}>
                {name}
              </a>
            )}{" "}
            {error ? (
              <span className="cf-attachment-list__error" role="alert">
                {error}
              </span>
            ) : progress !== undefined && progress < 100 ? (
              <progress className="cf-progress__track" max={100} value={progress} aria-label={name} />
            ) : size === undefined ? null : (
              <span className="cf-attachment-list__size">{formatBytes(size)}</span>
            )}
          </span>
          {error && onRetry ? (
            <button
              type="button"
              className="cf-icon-button"
              data-variant="ghost"
              data-size="sm"
              aria-label={texts.retry(name)}
              title={texts.retry(name)}
              onClick={() => onRetry(id)}
            >
              <span className="cf-attachment-list__retry-icon" aria-hidden="true" />
            </button>
          ) : null}
          {onRemove ? (
            <button
              type="button"
              className="cf-icon-button"
              data-variant="ghost"
              data-size="sm"
              aria-label={texts.remove(name)}
              title={texts.remove(name)}
              onClick={() => onRemove(id)}
            >
              <span className="cf-message-quote__remove-icon" aria-hidden="true" />
            </button>
          ) : null}
        </li>
      ))}
    </ul>
  );
});
