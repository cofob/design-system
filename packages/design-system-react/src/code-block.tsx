"use client";

import { Fragment, useEffect, useId, useRef, useState } from "react";
import type { CSSProperties, HTMLAttributes, KeyboardEvent } from "react";
import {
  copyText,
  splitCodeLines,
  terminalColorToCss,
  tokenizeBashCommand,
  tokenizeTerminalOutput,
} from "@cofob/design-system-css";
import type {
  BashToken,
  CodeBlockFile,
  TerminalCodeEntry,
  TerminalOutputToken,
  TerminalTextStyle,
} from "@cofob/design-system-css";
import { cx } from "./utils.js";
import type { DensityProps } from "./types.js";

type CopyState = "idle" | "copied" | "error";

interface CopyButtonProps {
  value: string;
  state: CopyState;
  onStateChange: (state: CopyState) => void;
  label: string;
  copiedLabel: string;
  errorLabel: string;
  ariaLabel: string;
  copiedAriaLabel: string;
  errorAriaLabel: string;
  resetAfter: number;
}

function BashTokenView({ token }: { token: BashToken }) {
  if (token.kind === "plain") return token.value;
  return (
    <span className="cf-syntax-token" data-token={token.kind}>
      {token.value}
    </span>
  );
}

type TerminalTokenCssProperties = CSSProperties & {
  "--cf-terminal-token-foreground"?: string;
  "--cf-terminal-token-background"?: string;
  "--cf-terminal-token-underline"?: string;
  "--cf-terminal-token-decoration-line"?: string;
  "--cf-terminal-token-decoration-style"?: string;
};

function terminalTokenStyle(style: TerminalTextStyle): TerminalTokenCssProperties | undefined {
  const decorations = [
    style.underline ? "underline" : undefined,
    style.strikethrough ? "line-through" : undefined,
    style.overline ? "overline" : undefined,
  ].filter(Boolean);
  const properties: TerminalTokenCssProperties = {};
  if (style.foreground) properties["--cf-terminal-token-foreground"] = terminalColorToCss(style.foreground);
  if (style.background) {
    properties["--cf-terminal-token-background"] = terminalColorToCss(style.background, "background");
  }
  if (style.underlineColor) {
    properties["--cf-terminal-token-underline"] = terminalColorToCss(style.underlineColor);
  }
  if (decorations.length) properties["--cf-terminal-token-decoration-line"] = decorations.join(" ");
  if (style.underline) {
    properties["--cf-terminal-token-decoration-style"] =
      style.underline === "curly" ? "wavy" : style.underline === "single" ? "solid" : style.underline;
  }
  return Object.keys(properties).length ? properties : undefined;
}

function hasTerminalStyle(style: TerminalTextStyle): boolean {
  return Object.keys(style).length > 0;
}

function TerminalOutputTokenView({ token }: { token: TerminalOutputToken }) {
  if (!hasTerminalStyle(token.style)) return token.value;
  return (
    <span
      className="cf-terminal-output__token"
      data-bold={token.style.bold || undefined}
      data-dim={token.style.dim || undefined}
      data-italic={token.style.italic || undefined}
      data-underline={token.style.underline}
      data-inverse={token.style.inverse || undefined}
      data-concealed={token.style.concealed || undefined}
      data-strikethrough={token.style.strikethrough || undefined}
      data-overline={token.style.overline || undefined}
      aria-hidden={token.style.concealed || undefined}
      style={terminalTokenStyle(token.style)}
    >
      {token.value}
    </span>
  );
}

interface TerminalOutputRun {
  href?: string;
  tokens: TerminalOutputToken[];
}

function groupTerminalOutput(tokens: TerminalOutputToken[]): TerminalOutputRun[] {
  const runs: TerminalOutputRun[] = [];
  for (const token of tokens) {
    const previous = runs.at(-1);
    if (previous && previous.href === token.href) previous.tokens.push(token);
    else runs.push({ ...(token.href ? { href: token.href } : {}), tokens: [token] });
  }
  return runs;
}

function TerminalOutputView({ output }: { output: string }) {
  return groupTerminalOutput(tokenizeTerminalOutput(output)).map((run, runIndex) => {
    const content = run.tokens.map((token, tokenIndex) => (
      <TerminalOutputTokenView token={token} key={tokenIndex} />
    ));
    if (!run.href || run.tokens.every((token) => token.style.concealed)) {
      return <Fragment key={runIndex}>{content}</Fragment>;
    }
    return (
      <a
        className="cf-terminal-output__link"
        href={run.href}
        target="_blank"
        rel="noopener noreferrer"
        key={runIndex}
      >
        {content}
      </a>
    );
  });
}

function copyStatusText(state: CopyState): string {
  if (state === "copied") return "Copied to clipboard.";
  return state === "error" ? "Could not copy to clipboard." : "";
}

/** Keeps the visible label in the accessible name when the caller changes the label. */
function accessibleLabel(label: string, name: string, position?: number): string {
  if (name.toLowerCase().includes(label.toLowerCase())) return name;
  return position === undefined ? label : `${label} ${position}`;
}

function CopyButton({
  value,
  state,
  onStateChange,
  label,
  copiedLabel,
  errorLabel,
  ariaLabel,
  copiedAriaLabel,
  errorAriaLabel,
  resetAfter,
}: CopyButtonProps) {
  const resetTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  // Set on mount only, so initDesignSystem() can still serve markup that never hydrates.
  useEffect(() => buttonRef.current?.setAttribute("data-cf-copy-managed", "true"), []);

  useEffect(
    () => () => {
      if (resetTimer.current) clearTimeout(resetTimer.current);
    },
    [],
  );

  const visibleLabel = state === "copied" ? copiedLabel : state === "error" ? errorLabel : label;
  const activeAriaLabel =
    state === "copied" ? copiedAriaLabel : state === "error" ? errorAriaLabel : ariaLabel;

  return (
    <button
      ref={buttonRef}
      type="button"
      className="cf-code-copy"
      data-cf-copy-button
      data-copied-label={copiedLabel}
      data-copy-error-label={errorLabel}
      data-copy-state={state}
      aria-label={activeAriaLabel}
      onClick={async () => {
        if (resetTimer.current) clearTimeout(resetTimer.current);
        try {
          await copyText(value);
          onStateChange("copied");
        } catch {
          onStateChange("error");
        }
        if (resetTimer.current) clearTimeout(resetTimer.current);
        resetTimer.current = setTimeout(() => onStateChange("idle"), resetAfter);
      }}
    >
      <span data-cf-copy-label>{visibleLabel}</span>
    </button>
  );
}

export interface CodeBlockProps
  extends Omit<HTMLAttributes<HTMLDivElement>, "children" | "title">, DensityProps {
  code?: string;
  files?: readonly CodeBlockFile[];
  language?: string;
  showLanguage?: boolean;
  /** Text in the place of the language, such as a file name. */
  title?: string;
  lineNumbers?: boolean;
  /** Numbers of the marked lines, from 1. */
  highlightLines?: readonly number[];
  copyable?: boolean;
  copyLabel?: string;
  copiedLabel?: string;
  copyErrorLabel?: string;
  copyResetAfter?: number;
}

function CodeLines({ code, highlightLines = [] }: { code: string; highlightLines?: readonly number[] }) {
  return splitCodeLines(code).map((line, index) => (
    <span
      className="cf-code-block__line"
      data-highlighted={highlightLines.includes(index + 1) || undefined}
      key={index}
    >
      {line}
    </span>
  ));
}

export function CodeBlock({
  code: singleCode = "",
  files = [],
  language,
  showLanguage,
  title,
  lineNumbers = false,
  highlightLines,
  copyable = true,
  copyLabel = "Copy",
  copiedLabel = "Copied",
  copyErrorLabel = "Try again",
  copyResetAfter = 1800,
  density,
  className,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledby,
  ...props
}: CodeBlockProps) {
  const defaultLabel = title ?? (language ? `${language} code` : "Code");
  const [copyState, setCopyState] = useState<CopyState>("idle");
  const id = useId();
  const tabs = useRef<Array<HTMLButtonElement | null>>([]);
  const [selectedFile, setSelectedFile] = useState(0);
  const hasFiles = files.length > 0;
  const selected = Math.min(selectedFile, files.length - 1);
  const code = files[selected]?.code ?? singleCode;
  const displaysLanguage = !hasFiles && !title && Boolean(language) && (showLanguage ?? true);
  const hasToolbar = hasFiles || Boolean(title) || displaysLanguage || copyable;
  const renderCode = (source: string, lines?: readonly number[]) => (
    <code data-cf-copy-source>
      {lineNumbers || lines?.length ? <CodeLines code={source} highlightLines={lines} /> : source}
    </code>
  );
  const status = (
    <span className="cf-visually-hidden" aria-live="polite" data-cf-copy-status>
      {copyStatusText(copyState)}
    </span>
  );
  const moveToFile = (event: KeyboardEvent<HTMLButtonElement>) => {
    const isRtl = getComputedStyle(event.currentTarget).direction === "rtl";
    const next = {
      [isRtl ? "ArrowRight" : "ArrowLeft"]: selected - 1,
      [isRtl ? "ArrowLeft" : "ArrowRight"]: selected + 1,
      Home: 0,
      End: files.length - 1,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    const index = (next + files.length) % files.length;
    setSelectedFile(index);
    tabs.current[index]?.focus();
  };

  return (
    <div
      className={cx("cf-code-block", className)}
      data-density={density}
      data-language={language || undefined}
      data-line-numbers={lineNumbers || undefined}
      data-copyable={copyable || undefined}
      data-cf-copy-scope
      {...props}
    >
      {hasToolbar ? (
        <div className="cf-code-block__toolbar">
          {hasFiles ? (
            <div
              className="cf-code-block__files"
              role="tablist"
              aria-label={ariaLabel ?? (ariaLabelledby ? undefined : "Files")}
              aria-labelledby={ariaLabelledby}
            >
              {files.map((file, index) => (
                <button
                  ref={(node) => {
                    tabs.current[index] = node;
                  }}
                  className="cf-code-block__file"
                  type="button"
                  role="tab"
                  id={`${id}-tab-${index}`}
                  aria-controls={`${id}-panel-${index}`}
                  aria-selected={index === selected}
                  tabIndex={index === selected ? 0 : -1}
                  onClick={() => setSelectedFile(index)}
                  onKeyDown={moveToFile}
                  key={index}
                >
                  {file.name}
                </button>
              ))}
            </div>
          ) : title ? (
            <span className="cf-code-block__title">{title}</span>
          ) : displaysLanguage ? (
            <span className="cf-code-block__language">{language}</span>
          ) : (
            <span />
          )}
          {copyable ? (
            <CopyButton
              value={code}
              state={copyState}
              onStateChange={setCopyState}
              label={copyLabel}
              copiedLabel={copiedLabel}
              errorLabel={copyErrorLabel}
              ariaLabel={accessibleLabel(
                copyLabel,
                title && !hasFiles ? `Copy ${title}` : `Copy${language ? ` ${language}` : ""} code`,
              )}
              copiedAriaLabel={accessibleLabel(copiedLabel, "Code copied to clipboard")}
              errorAriaLabel={accessibleLabel(copyErrorLabel, "Could not copy code. Try again")}
              resetAfter={copyResetAfter}
            />
          ) : null}
        </div>
      ) : null}
      {hasFiles ? (
        <>
          {files.map((file, index) => (
            <pre
              className="cf-code-block__pre"
              role="tabpanel"
              id={`${id}-panel-${index}`}
              aria-labelledby={`${id}-tab-${index}`}
              tabIndex={0}
              hidden={index !== selected}
              key={index}
            >
              {renderCode(file.code, file.highlightLines)}
            </pre>
          ))}
          {status}
        </>
      ) : (
        <pre
          className="cf-code-block__pre"
          // Landmarks need distinct names, so only a caller-provided one makes the code a region.
          role={ariaLabel || ariaLabelledby ? "region" : "group"}
          aria-label={ariaLabel ?? (ariaLabelledby ? undefined : defaultLabel)}
          aria-labelledby={ariaLabelledby}
          tabIndex={0}
        >
          {renderCode(code, highlightLines)}
          {status}
        </pre>
      )}
    </div>
  );
}

interface TerminalEntryViewProps extends Required<
  Pick<
    TerminalCodeBlockProps,
    "prompt" | "copyable" | "copyLabel" | "copiedLabel" | "copyErrorLabel" | "copyResetAfter" | "outputLabel"
  >
> {
  entry: TerminalCodeEntry;
  index: number;
}

function TerminalEntryView({
  entry,
  index,
  prompt,
  copyable,
  copyLabel,
  copiedLabel,
  copyErrorLabel,
  copyResetAfter,
  outputLabel,
}: TerminalEntryViewProps) {
  const [copyState, setCopyState] = useState<CopyState>("idle");
  return (
    <div className="cf-terminal-code-block__entry" data-cf-copy-scope>
      <div className="cf-terminal-code-block__command-row">
        <span className="cf-terminal-code-block__prompt" aria-hidden="true">
          {prompt}
        </span>
        <pre className="cf-terminal-code-block__command">
          <code data-cf-copy-source data-language="bash">
            {tokenizeBashCommand(entry.command).map((token, tokenIndex) => (
              <BashTokenView token={token} key={tokenIndex} />
            ))}
          </code>
        </pre>
        {copyable ? (
          <CopyButton
            value={entry.command}
            state={copyState}
            onStateChange={setCopyState}
            label={copyLabel}
            copiedLabel={copiedLabel}
            errorLabel={copyErrorLabel}
            ariaLabel={accessibleLabel(copyLabel, `Copy command ${index + 1}`, index + 1)}
            copiedAriaLabel={accessibleLabel(
              copiedLabel,
              `Command ${index + 1} copied to clipboard`,
              index + 1,
            )}
            errorAriaLabel={accessibleLabel(
              copyErrorLabel,
              `Could not copy command ${index + 1}. Try again`,
              index + 1,
            )}
            resetAfter={copyResetAfter}
          />
        ) : null}
      </div>
      {entry.output !== undefined ? (
        <pre
          className="cf-terminal-code-block__output"
          role="group"
          tabIndex={0}
          aria-label={`${outputLabel} ${index + 1}`}
        >
          <code>
            <TerminalOutputView output={entry.output} />
          </code>
        </pre>
      ) : null}
      <span className="cf-visually-hidden" aria-live="polite" data-cf-copy-status>
        {copyStatusText(copyState)}
      </span>
    </div>
  );
}

export interface TerminalCodeBlockProps
  extends Omit<HTMLAttributes<HTMLDivElement>, "children">, DensityProps {
  entries: readonly TerminalCodeEntry[];
  label?: string;
  prompt?: string;
  copyable?: boolean;
  copyLabel?: string;
  copiedLabel?: string;
  copyErrorLabel?: string;
  copyResetAfter?: number;
  outputLabel?: string;
}

export function TerminalCodeBlock({
  entries,
  label: callerLabel,
  prompt = "$",
  copyable = true,
  copyLabel = "Copy command",
  copiedLabel = "Copied",
  copyErrorLabel = "Try again",
  copyResetAfter = 1800,
  outputLabel = "Command output",
  density,
  className,
  ...props
}: TerminalCodeBlockProps) {
  const label = callerLabel ?? "Terminal";
  const isRegion = Boolean(callerLabel || props["aria-label"] || props["aria-labelledby"]);
  return (
    <div
      className={cx("cf-terminal-code-block", className)}
      data-density={density}
      role={isRegion ? "region" : "group"}
      aria-label={label}
      {...props}
    >
      <div className="cf-terminal-code-block__toolbar">
        <span className="cf-terminal-code-block__label">{label}</span>
      </div>
      <div className="cf-terminal-code-block__entries">
        {entries.map((entry, index) => (
          <TerminalEntryView
            entry={entry}
            index={index}
            prompt={prompt}
            copyable={copyable}
            copyLabel={copyLabel}
            copiedLabel={copiedLabel}
            copyErrorLabel={copyErrorLabel}
            copyResetAfter={copyResetAfter}
            outputLabel={outputLabel}
            key={`${entry.command}:${index}`}
          />
        ))}
      </div>
    </div>
  );
}
