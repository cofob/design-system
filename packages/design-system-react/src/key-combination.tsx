import { getKeyboardLabel } from "@cofob/design-system-css";
import { Fragment } from "react";

export interface KeyCombinationProps {
  keys: readonly string[];
  separator: string;
  label: string | undefined;
}

export function KeyCombination({ keys, separator, label }: KeyCombinationProps) {
  return (
    <>
      <span className="cf-visually-hidden">{label ?? getKeyboardLabel(keys, separator)}</span>
      <span className="cf-kbd__keys" aria-hidden="true">
        {keys.map((key, index) => (
          <Fragment key={`${index}-${key}`}>
            {index > 0 ? <span className="cf-kbd__separator">{separator}</span> : null}
            <kbd className="cf-kbd__key">{key}</kbd>
          </Fragment>
        ))}
      </span>
    </>
  );
}
