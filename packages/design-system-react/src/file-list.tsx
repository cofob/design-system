"use client";

import { useEffect, useId, useRef } from "react";
import { formatBytes } from "@cofob/design-system-css";
import type { FileUploadLabels, FileUploadState } from "@cofob/design-system-css";

function FileThumbnail({ file }: { file: File }) {
  const imageRef = useRef<HTMLImageElement>(null);
  useEffect(() => {
    const image = imageRef.current;
    if (!image) return;
    const url = URL.createObjectURL(file);
    image.src = url;
    image.hidden = false;
    return () => URL.revokeObjectURL(url);
  }, [file]);
  // The browser cannot decode every image type.
  return (
    <img
      ref={imageRef}
      className="cf-file-upload__thumbnail"
      alt=""
      onError={(event) => (event.currentTarget.hidden = true)}
    />
  );
}

export interface FileListItemProps {
  file: File;
  state: FileUploadState | undefined;
  labels: FileUploadLabels;
  removeLabel: string;
  thumbnails: boolean;
  disabled: boolean;
  onRemove: () => void;
  onRetry: (() => void) | undefined;
}

/** One selected file with its upload state. */
export function FileListItem({
  file,
  state,
  labels,
  removeLabel,
  thumbnails,
  disabled,
  onRemove,
  onRetry,
}: FileListItemProps) {
  const nameId = useId();
  const retryId = useId();
  const progress = state?.error ? undefined : state?.progress;
  return (
    <li className="cf-file-upload__file" data-invalid={Boolean(state?.error) || undefined}>
      {thumbnails && file.type.startsWith("image/") ? <FileThumbnail file={file} /> : null}
      <span className="cf-file-upload__details">
        <span id={nameId}>{file.name}</span>{" "}
        <span className="cf-file-upload__file-meta">{formatBytes(file.size)}</span>{" "}
        {progress === undefined ? null : progress < 100 ? (
          <progress className="cf-progress__track" max={100} value={progress} aria-labelledby={nameId} />
        ) : (
          <span className="cf-file-upload__file-meta">{labels.uploaded}</span>
        )}
        {state?.error ? (
          <span className="cf-file-upload__error" role="alert">
            {state.error}
          </span>
        ) : null}
      </span>
      {state?.error && onRetry ? (
        <button
          className="cf-file-upload__retry"
          type="button"
          id={retryId}
          aria-labelledby={`${retryId} ${nameId}`}
          disabled={disabled}
          onClick={onRetry}
        >
          {labels.retry}
        </button>
      ) : null}
      <button
        className="cf-file-upload__remove"
        type="button"
        aria-label={removeLabel}
        disabled={disabled}
        onClick={onRemove}
      >
        {labels.remove}
      </button>
    </li>
  );
}
