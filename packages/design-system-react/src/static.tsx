import { forwardRef, Fragment, useId } from "react";
import type {
  AnchorHTMLAttributes,
  ButtonHTMLAttributes,
  CSSProperties,
  ForwardedRef,
  HTMLAttributes,
  ImgHTMLAttributes,
  InputHTMLAttributes,
  ProgressHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TableHTMLAttributes,
  TextareaHTMLAttributes,
} from "react";
import {
  getAriaKeyShortcuts,
  getBadgeName,
  getBadgeText,
  getPagination,
  getThemeScript,
  splitHighlight,
  THEME_STORAGE_KEY,
} from "@cofob/design-system-css";
import type {
  NavbarCollapseAt,
  NavbarMenuVariant,
  NavbarSurface,
  TableSort,
  TooltipPlacement,
} from "@cofob/design-system-css";
import type {
  ButtonVariant,
  ChatMessage,
  DensityProps,
  FooterGroup,
  ImageSource,
  LinkItem,
  LucideIcon,
  PaginationItem,
  PostSummary,
  Size,
  SurfaceVariant,
  ThemePreference,
  Tone,
} from "./types.js";
import { CharacterCounter } from "./character-counter.js";
import { checkedChange } from "./choice.js";
import type { ChoiceProps } from "./choice.js";
import { FieldMessage, FieldMessageProvider } from "./field-message.js";
import { LoadingSpinner } from "./loading-spinner.js";
import { MixedInput } from "./mixed-input.js";
import { TableSortProvider } from "./table-sort.js";
import { TooltipButton } from "./tooltip-button.js";
import { cx, externalLinkProps, firstCharacter, slugId } from "./utils.js";

export { SkipLink } from "./skip-link.js";
export type { SkipLinkProps } from "./skip-link.js";
export { Split } from "./split.js";
export type { SplitProps } from "./split.js";
export { Code, Highlight } from "./prose.js";
export type { CodeCopyMode, CodeProps, HighlightProps } from "./prose.js";
export { DateField, TimeField } from "./date-field.js";
export type { DateFieldProps, TimeFieldProps } from "./date-field.js";
export { Fieldset } from "./fieldset.js";
export type { FieldsetProps } from "./fieldset.js";
export { TableEmpty, TableSkeleton } from "./table-parts.js";
export type { TableEmptyProps, TableSkeletonProps } from "./table-parts.js";
export { FormatBytes, FormatNumber, Meter, Sparkline, StatusIndicator } from "./status.js";
export type {
  FormatBytesProps,
  FormatNumberProps,
  MeterProps,
  SparklineProps,
  StatusIndicatorProps,
} from "./status.js";
export { List } from "./list.js";
export type { ListItem, ListProps } from "./list.js";
import { defaultChatThreadLabels, getChatRows } from "@cofob/design-system-css";
import type { ChatThreadLabels } from "@cofob/design-system-css";
import { ChatScroll } from "./chat-scroll.js";
export { Captcha } from "./captcha.js";
export type { CaptchaProps } from "./captcha.js";
export { Radio } from "./choice.js";
export type { RadioProps } from "./choice.js";
export { CodeBlock, TerminalCodeBlock } from "./code-block.js";
export type { CodeBlockProps, TerminalCodeBlockProps } from "./code-block.js";
export { RadioGroup } from "./radio-group.js";
export type { RadioGroupProps, RadioOption } from "./radio-group.js";
export { ButtonGroup, Grid, VisuallyHidden } from "./layout.js";
export type { ButtonGroupProps, GridProps, VisuallyHiddenProps } from "./layout.js";
export { DescriptionList, Figure, Kbd, Stat, Timeline } from "./data-display.js";
export type {
  DescriptionListItem,
  DescriptionListProps,
  FigureProps,
  KbdProps,
  StatProps,
  StatTrend,
  TimelineItem,
  TimelineProps,
} from "./data-display.js";

export interface ThemeScriptProps {
  storageKey?: string;
  /** Match the `defaultPreference` of ThemeProvider. */
  defaultPreference?: ThemePreference;
  nonce?: string;
}

/** Place in document head before styles/content to prevent a theme flash. */
export function ThemeScript({
  storageKey = THEME_STORAGE_KEY,
  defaultPreference = "system",
  nonce,
}: ThemeScriptProps) {
  return (
    <script
      nonce={nonce}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: getThemeScript(storageKey, defaultPreference) }}
    />
  );
}

export interface AppShellProps extends HTMLAttributes<HTMLDivElement>, DensityProps {
  /** Width of the content of Container, Navbar, and Footer. */
  width?: "default" | "wide" | "full";
  /** Makes the shell as high as the window. The page does not scroll, only main and the parts in it. */
  fullHeight?: boolean;
}

export function AppShell({
  width = "default",
  fullHeight = false,
  density,
  className,
  ...props
}: AppShellProps) {
  return (
    <div
      className={cx("cf-app-shell", className)}
      data-density={density}
      data-width={width === "default" ? undefined : width}
      data-full-height={fullHeight || undefined}
      {...props}
    />
  );
}

export interface HeadingProps extends HTMLAttributes<HTMLHeadingElement>, DensityProps {
  level?: 1 | 2 | 3 | 4 | 5 | 6;
  size?: Size | "xl" | "2xl";
  /** Cuts the text after this number of lines. */
  lines?: 1 | 2 | 3;
}

export const Heading = forwardRef<HTMLHeadingElement, HeadingProps>(function Heading(
  { level = 2, size, lines, density, className, ...props },
  ref,
) {
  const Component = `h${level}` as "h1" | "h2" | "h3" | "h4" | "h5" | "h6";
  return (
    <Component
      ref={ref}
      className={cx("cf-heading", className)}
      data-density={density}
      data-size={size}
      data-level={level}
      data-lines={lines}
      {...props}
    />
  );
});

export interface TextProps extends HTMLAttributes<HTMLElement>, DensityProps {
  as?: "p" | "span" | "div";
  size?: Size;
  tone?: "default" | "muted" | "subtle";
  /** Cuts the text after this number of lines. */
  lines?: 1 | 2 | 3;
}

export function Text({
  as: Component = "p",
  size = "md",
  tone = "default",
  lines,
  density,
  className,
  ...props
}: TextProps) {
  return (
    <Component
      className={cx("cf-text", className)}
      data-density={density}
      data-size={size}
      data-tone={tone === "default" ? undefined : tone}
      data-lines={lines}
      {...props}
    />
  );
}

export interface LinkProps extends AnchorHTMLAttributes<HTMLAnchorElement>, DensityProps {
  external?: boolean;
  quiet?: boolean;
  underline?: "always" | "hover" | "none";
}

export const Link = forwardRef<HTMLAnchorElement, LinkProps>(function Link(
  { external, quiet = false, underline, density, className, children, ...props },
  ref,
) {
  return (
    <a
      ref={ref}
      className={cx("cf-link", className)}
      data-density={density}
      data-quiet={quiet || undefined}
      data-underline={underline}
      {...externalLinkProps(external)}
      {...props}
    >
      {children}
      {external ? <span className="cf-visually-hidden"> (opens in a new tab)</span> : null}
    </a>
  );
});

export interface ProseProps extends HTMLAttributes<HTMLElement>, DensityProps {
  size?: "narrow" | "default" | "full";
  /** Limits the length of text lines. Code, tables, and figures keep the complete width. */
  readableText?: boolean;
}

export function Prose({ size = "narrow", readableText = false, density, className, ...props }: ProseProps) {
  return (
    <article
      className={cx("cf-prose", className)}
      data-density={density}
      data-size={size}
      data-readable-text={readableText || undefined}
      {...props}
    />
  );
}

export interface BreadcrumbItem {
  label: ReactNode;
  href?: string;
  current?: boolean;
}

export interface BreadcrumbsProps extends HTMLAttributes<HTMLElement>, DensityProps {
  items: readonly BreadcrumbItem[];
  label?: string;
}

export function Breadcrumbs({ items, label = "Breadcrumb", density, className, ...props }: BreadcrumbsProps) {
  return (
    <nav className={cx("cf-breadcrumbs", className)} data-density={density} aria-label={label} {...props}>
      <ol className="cf-breadcrumbs__list">
        {items.map((item, index) => {
          const current = item.current ?? index === items.length - 1;
          return (
            <li className="cf-breadcrumbs__item" key={`${index}-${String(item.href ?? "current")}`}>
              {item.href && !current ? (
                <a className="cf-breadcrumbs__link" href={item.href}>
                  {item.label}
                </a>
              ) : (
                <span aria-current={current ? "page" : undefined}>{item.label}</span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

export interface TableProps extends TableHTMLAttributes<HTMLTableElement>, DensityProps {
  label: string;
  caption?: ReactNode;
  headerTone?: "strong" | "muted";
  striped?: boolean;
  minWidth?: string;
  /** Limits the height. The rows then scroll below the header. */
  maxHeight?: string;
  /** Position of the content in each cell. Use middle for rows with buttons or fields. */
  verticalAlign?: "top" | "middle";
  /** Sorted column, or null. The application sorts the rows. */
  sort?: TableSort | null;
  defaultSort?: TableSort | null;
  onSortChange?: (sort: TableSort) => void;
  containerClassName?: string;
}

export function Table({
  label,
  caption,
  density,
  headerTone = "strong",
  striped = true,
  minWidth = "36rem",
  maxHeight,
  verticalAlign,
  sort,
  defaultSort,
  onSortChange,
  containerClassName,
  className,
  children,
  ...props
}: TableProps) {
  const sortable = sort !== undefined || defaultSort !== undefined || onSortChange !== undefined;
  return (
    <div
      className={cx("cf-table-container", containerClassName)}
      data-density={density}
      // Not a region: a landmark must not have the name of the section around it.
      role="group"
      aria-label={label}
      tabIndex={0}
      style={{ "--cf-table-min-width": minWidth, "--cf-table-max-height": maxHeight } as CSSProperties}
    >
      <table
        className={cx("cf-table", className)}
        aria-label={label}
        data-header-tone={headerTone}
        data-striped={striped || undefined}
        data-vertical-align={verticalAlign}
        {...props}
      >
        {caption ? <caption>{caption}</caption> : null}
        {sortable ? (
          <TableSortProvider sort={sort} defaultSort={defaultSort} onSortChange={onSortChange}>
            {children}
          </TableSortProvider>
        ) : (
          children
        )}
      </table>
    </div>
  );
}

export interface ContainerProps extends HTMLAttributes<HTMLDivElement>, DensityProps {
  size?: "narrow" | "default" | "wide" | "full" | "sm" | "md" | "lg";
}

export function Container({ size = "default", density, className, ...props }: ContainerProps) {
  return (
    <div
      className={cx("cf-container", className)}
      data-density={density}
      data-size={size}
      data-width={size === "sm" ? "narrow" : size}
      {...props}
    />
  );
}

export interface SectionProps extends Omit<HTMLAttributes<HTMLElement>, "title">, DensityProps {
  /** Short text above the title. */
  eyebrow?: ReactNode;
  /** Heading of level 2. It also names the section. */
  title?: ReactNode;
  titleSize?: "md" | "lg" | "xl";
  description?: ReactNode;
  /** Side by side puts the title next to the content if there is space. */
  layout?: "stacked" | "side-by-side";
  spacing?: Size;
  surface?: "canvas" | "subtle" | "accent";
}

export const Section = forwardRef<HTMLElement, SectionProps>(function Section(
  {
    eyebrow,
    title,
    titleSize = "xl",
    description,
    layout = "stacked",
    spacing,
    surface = "canvas",
    density,
    className,
    children,
    ...props
  },
  ref,
) {
  const titleId = useId();
  const sideBySide = layout === "side-by-side";
  return (
    <section
      ref={ref}
      aria-labelledby={title && !props["aria-label"] ? titleId : undefined}
      className={cx("cf-section", className)}
      data-density={density}
      data-layout={sideBySide ? layout : undefined}
      data-spacing={spacing}
      data-surface={surface}
      {...props}
    >
      {eyebrow || title || description ? (
        <header className="cf-section__header">
          {eyebrow ? <p className="cf-section__eyebrow">{eyebrow}</p> : null}
          {title ? (
            <h2 className="cf-heading" data-size={titleSize} id={titleId}>
              {title}
            </h2>
          ) : null}
          {description ? (
            <p className="cf-text" data-tone="muted">
              {description}
            </p>
          ) : null}
        </header>
      ) : null}
      {sideBySide ? <div className="cf-section__content">{children}</div> : children}
    </section>
  );
});

export interface StackProps extends HTMLAttributes<HTMLElement>, DensityProps {
  as?: "div" | "ul" | "ol";
  gap?: "none" | "xs" | "sm" | "md" | "lg" | "xl";
  align?: "start" | "center" | "end" | "stretch";
}

export const Stack = forwardRef<HTMLElement, StackProps>(function Stack(
  { as = "div", gap = "md", align = "stretch", density, className, ...props },
  ref,
) {
  const Component = as as "div";
  return (
    <Component
      ref={ref as ForwardedRef<HTMLDivElement>}
      className={cx("cf-stack", className)}
      data-density={density}
      data-gap={gap}
      data-align={align}
      {...props}
    />
  );
});

export interface InlineProps extends HTMLAttributes<HTMLElement>, DensityProps {
  as?: "div" | "ul" | "ol";
  gap?: "none" | "xs" | "sm" | "md" | "lg" | "xl";
  align?: "start" | "center" | "end" | "baseline" | "stretch";
  justify?: "start" | "center" | "end" | "between";
  wrap?: boolean;
}

export const Inline = forwardRef<HTMLElement, InlineProps>(function Inline(
  { as = "div", gap = "md", align = "center", justify = "start", wrap = true, density, className, ...props },
  ref,
) {
  const Component = as as "div";
  return (
    <Component
      ref={ref as ForwardedRef<HTMLDivElement>}
      className={cx("cf-inline", className)}
      data-density={density}
      data-gap={gap}
      data-align={align}
      data-justify={justify}
      data-wrap={wrap}
      {...props}
    />
  );
});

function Icon({ icon: Icon, node }: { icon?: LucideIcon; node?: ReactNode }) {
  if (node)
    return (
      <span className="cf-icon" aria-hidden="true">
        {node}
      </span>
    );
  if (Icon) return <Icon className="cf-icon" aria-hidden="true" focusable="false" />;
  return null;
}

export interface ButtonProps
  extends
    ButtonHTMLAttributes<HTMLButtonElement>,
    Pick<AnchorHTMLAttributes<HTMLAnchorElement>, "href" | "target" | "rel" | "download">,
    DensityProps {
  variant?: ButtonVariant;
  size?: Size;
  loading?: boolean;
  fullWidth?: boolean;
  startIcon?: LucideIcon;
  endIcon?: LucideIcon;
  startIconNode?: ReactNode;
  endIconNode?: ReactNode;
}

/** With `href`, a button is a link. A disabled or loading link has no `href`, so that nobody can follow it. */
function linkAttributes(href: string | undefined, disabled: boolean | undefined, loading: boolean) {
  if (href === undefined) return undefined;
  return {
    type: undefined,
    disabled: undefined,
    ...(disabled || loading
      ? { href: undefined, onClick: undefined, role: "link", "aria-disabled": true }
      : {}),
    // The link keeps the focus while it loads.
    ...(loading && !disabled ? { tabIndex: 0 } : {}),
  };
}

export const Button = forwardRef<HTMLButtonElement | HTMLAnchorElement, ButtonProps>(function Button(
  {
    variant = "primary",
    size = "md",
    loading = false,
    fullWidth = false,
    startIcon,
    endIcon,
    startIconNode,
    endIconNode,
    disabled,
    density,
    className,
    children,
    type = "button",
    ...props
  },
  ref,
) {
  const Component = (props.href === undefined ? "button" : "a") as "button";
  return (
    <Component
      ref={ref as ForwardedRef<HTMLButtonElement>}
      type={type}
      className={cx("cf-button", className)}
      data-density={density}
      data-variant={variant}
      data-tone={variant === "danger" ? "danger" : undefined}
      data-size={size}
      data-loading={loading || undefined}
      data-full-width={fullWidth || undefined}
      disabled={disabled}
      aria-disabled={loading || undefined}
      aria-busy={loading || undefined}
      {...props}
      {...linkAttributes(props.href, disabled, loading)}
    >
      {loading ? <LoadingSpinner /> : null}
      {!loading ? <Icon icon={startIcon} node={startIconNode} /> : null}
      <span className="cf-button__label">{children}</span>
      {!loading ? <Icon icon={endIcon} node={endIconNode} /> : null}
    </Component>
  );
});

export interface IconButtonProps
  extends
    Omit<
      ButtonProps,
      "children" | "fullWidth" | "size" | "startIcon" | "endIcon" | "startIconNode" | "endIconNode"
    >,
    DensityProps {
  label: string;
  icon?: LucideIcon;
  size?: Size | "xs";
  /** Shows the label and the shortcut as a tooltip, on this side of the button. True is `top`. */
  tooltip?: boolean | TooltipPlacement;
  /** Shortcut such as `mod+d`, for assistive technology and the tooltip. The button does not listen for it. */
  shortcut?: string;
  tone?: Tone;
  /** Count, or true for a dot. Zero shows nothing. */
  badge?: number | boolean;
  badgeLabel?: string;
  children?: ReactNode;
}

export const IconButton = forwardRef<HTMLButtonElement | HTMLAnchorElement, IconButtonProps>(
  function IconButton(
    {
      label,
      icon,
      children,
      variant = "secondary",
      tone,
      badge,
      badgeLabel,
      size = "md",
      loading = false,
      disabled,
      tooltip = false,
      shortcut,
      density,
      className,
      type = "button",
      title,
      ...props
    },
    ref,
  ) {
    const name = getBadgeName(label, badge, badgeLabel);
    const Component = (props.href === undefined ? "button" : "a") as "button";
    const attributes = {
      ref: ref as ForwardedRef<HTMLButtonElement>,
      type,
      className: cx("cf-icon-button", className),
      "data-density": density,
      "data-variant": variant === "secondary" ? undefined : variant,
      "data-tone": variant === "danger" ? "danger" : tone,
      "data-size": size,
      "data-loading": loading || undefined,
      "data-badge": getBadgeText(badge) ?? undefined,
      disabled: disabled,
      "aria-disabled": loading || undefined,
      "aria-label": name,
      "aria-busy": loading || undefined,
      // A disabled button gets no focus and no pointer events, so only the browser can show its name.
      title: title ?? (tooltip && !disabled ? undefined : name),
      "aria-keyshortcuts": getAriaKeyShortcuts(shortcut ?? "") || undefined,
      ...props,
      ...linkAttributes(props.href, disabled, loading),
    };
    const content = loading ? <LoadingSpinner /> : <Icon icon={icon} node={children} />;
    return tooltip ? (
      <TooltipButton
        component={Component}
        placement={tooltip === true ? "top" : tooltip}
        shortcut={shortcut}
        {...attributes}
      >
        {content}
      </TooltipButton>
    ) : (
      <Component {...attributes}>{content}</Component>
    );
  },
);

export interface FieldProps extends HTMLAttributes<HTMLDivElement>, DensityProps {
  label: ReactNode;
  htmlFor?: string;
  hint?: ReactNode;
  error?: ReactNode;
  required?: boolean;
  hintId?: string;
  errorId?: string;
}

export function Field({
  label,
  htmlFor,
  hint,
  error,
  required,
  hintId,
  errorId,
  density,
  className,
  children,
  ...props
}: FieldProps) {
  const resolvedHintId = hintId ?? (htmlFor ? `${htmlFor}-hint` : undefined);
  const resolvedErrorId = errorId ?? (htmlFor ? `${htmlFor}-error` : undefined);
  return (
    <div
      className={cx("cf-field", className)}
      data-density={density}
      data-invalid={Boolean(error) || undefined}
      {...props}
    >
      <label className="cf-field__label" htmlFor={htmlFor}>
        {label}
        {required ? (
          <span className="cf-field__required" aria-hidden="true">
            *
          </span>
        ) : null}
      </label>
      <FieldMessageProvider shown={error ? "error" : hint ? "hint" : undefined}>
        {children}
      </FieldMessageProvider>
      {error ? (
        <div className="cf-field__error" id={resolvedErrorId} role="alert">
          {error}
        </div>
      ) : null}
      {!error && hint ? (
        <div className="cf-field__hint" id={resolvedHintId}>
          {hint}
        </div>
      ) : null}
    </div>
  );
}

interface FormControlPresentation extends DensityProps {
  label?: ReactNode;
  hint?: ReactNode;
  error?: ReactNode;
  size?: Size;
}

/** Without a label there is no Field. The message follows the control, which stays the same element. */
function withMessage(
  control: ReactNode,
  { hint, error, hintId, errorId }: Pick<FieldProps, "hint" | "error" | "hintId" | "errorId">,
) {
  return (
    <>
      {control}
      {error ? (
        <FieldMessage kind="error" id={errorId}>
          {error}
        </FieldMessage>
      ) : hint ? (
        <FieldMessage kind="hint" id={hintId}>
          {hint}
        </FieldMessage>
      ) : null}
    </>
  );
}

interface CharacterCountPresentation {
  /** Shows the number of characters next to `maxLength`. It needs `label` and `maxLength`. */
  showCount?: boolean;
  /** Text for screen readers before the number of characters that are left. */
  countLabel?: string;
}

export interface TextFieldProps
  extends
    Omit<InputHTMLAttributes<HTMLInputElement>, "size">,
    FormControlPresentation,
    CharacterCountPresentation {
  /** Content before the text, inside the field. Use null, not undefined, for content that comes and goes. */
  leading?: ReactNode;
  /** Content after the text, inside the field. Use null, not undefined, for content that comes and goes. */
  trailing?: ReactNode;
}

export const TextField = forwardRef<HTMLInputElement, TextFieldProps>(function TextField(
  {
    label,
    hint,
    error,
    size = "md",
    density,
    className,
    id,
    name,
    required,
    leading,
    trailing,
    showCount,
    countLabel,
    "aria-describedby": ariaDescribedBy,
    ...props
  },
  ref,
) {
  const generatedId = useId();
  const controlId = id ?? name ?? generatedId;
  const hintId = hint ? `${controlId}-hint` : undefined;
  const errorId = error ? `${controlId}-error` : undefined;
  // Null keeps the place of the content. The input would lose its text and the focus if its parent changed.
  const adorned = leading !== undefined || trailing !== undefined;
  const control = (
    <input
      ref={ref}
      id={controlId}
      name={name}
      className={adorned ? undefined : cx("cf-input", className)}
      data-density={label || adorned ? undefined : density}
      data-size={adorned ? undefined : size}
      aria-invalid={Boolean(error) || undefined}
      aria-describedby={[ariaDescribedBy, errorId ?? hintId].filter(Boolean).join(" ") || undefined}
      required={required}
      {...props}
    />
  );
  const input = adorned ? (
    <span className={cx("cf-input", className)} data-density={label ? undefined : density} data-size={size}>
      {leading ? <span className="cf-input__leading">{leading}</span> : null}
      {control}
      {trailing ? <span className="cf-input__trailing">{trailing}</span> : null}
    </span>
  ) : (
    control
  );
  if (!label) return withMessage(input, { hint, error, hintId, errorId });
  return (
    <Field
      density={density}
      label={label}
      htmlFor={controlId}
      hint={hint}
      error={error}
      required={required}
      hintId={hintId}
      errorId={errorId}
    >
      {input}
      {showCount && props.maxLength !== undefined ? (
        <CharacterCounter
          value={props.value ?? undefined}
          defaultValue={props.defaultValue}
          maxLength={props.maxLength}
          label={countLabel}
        />
      ) : null}
    </Field>
  );
});

export interface TextareaProps
  extends TextareaHTMLAttributes<HTMLTextAreaElement>, FormControlPresentation, CharacterCountPresentation {
  /** Grows with the text. `rows` is then the smallest height. */
  autosize?: boolean;
  /** Largest height with `autosize`, in rows. The text scrolls after it. */
  maxRows?: number;
}

function autosizeStyle(
  rows: number | undefined,
  maxRows: number | undefined,
  style: CSSProperties | undefined,
): CSSProperties {
  return { "--cf-textarea-rows": rows, "--cf-textarea-max-rows": maxRows, ...style } as CSSProperties;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  {
    label,
    hint,
    error,
    size = "md",
    density,
    className,
    id,
    name,
    required,
    rows,
    style,
    autosize,
    maxRows,
    showCount,
    countLabel,
    "aria-describedby": ariaDescribedBy,
    ...props
  },
  ref,
) {
  const generatedId = useId();
  const controlId = id ?? name ?? generatedId;
  const hintId = hint ? `${controlId}-hint` : undefined;
  const errorId = error ? `${controlId}-error` : undefined;
  const control = (
    <textarea
      ref={ref}
      id={controlId}
      name={name}
      className={cx("cf-textarea", className)}
      data-density={label ? undefined : density}
      data-size={size}
      data-autosize={autosize || undefined}
      rows={rows}
      style={autosize ? autosizeStyle(rows, maxRows, style) : style}
      aria-invalid={Boolean(error) || undefined}
      aria-describedby={[ariaDescribedBy, errorId ?? hintId].filter(Boolean).join(" ") || undefined}
      required={required}
      {...props}
    />
  );
  return label ? (
    <Field
      density={density}
      label={label}
      htmlFor={controlId}
      hint={hint}
      error={error}
      required={required}
      hintId={hintId}
      errorId={errorId}
    >
      {control}
      {showCount && props.maxLength !== undefined ? (
        <CharacterCounter
          value={props.value ?? undefined}
          defaultValue={props.defaultValue}
          maxLength={props.maxLength}
          label={countLabel}
        />
      ) : null}
    </Field>
  ) : (
    withMessage(control, { hint, error, hintId, errorId })
  );
});

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectProps
  extends Omit<SelectHTMLAttributes<HTMLSelectElement>, "size">, FormControlPresentation {
  /** Options in order. Use children for groups or other markup. */
  options?: readonly SelectOption[];
  /** Text shown until the user selects an option. */
  placeholder?: string;
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select(
  {
    label,
    hint,
    error,
    size = "md",
    density,
    className,
    id,
    name,
    required,
    children,
    options = [],
    placeholder,
    defaultValue,
    "aria-describedby": ariaDescribedBy,
    ...props
  },
  ref,
) {
  const generatedId = useId();
  const controlId = id ?? name ?? generatedId;
  const hintId = hint ? `${controlId}-hint` : undefined;
  const errorId = error ? `${controlId}-error` : undefined;
  const control = (
    <span
      className={cx("cf-select", className)}
      data-density={label ? undefined : density}
      data-size={size}
      data-invalid={Boolean(error) || undefined}
    >
      <select
        ref={ref}
        id={controlId}
        name={name}
        aria-invalid={Boolean(error) || undefined}
        aria-describedby={[ariaDescribedBy, errorId ?? hintId].filter(Boolean).join(" ") || undefined}
        required={required}
        // Without a value, the browser would select the first enabled option and not the placeholder.
        defaultValue={
          props.value === undefined ? (defaultValue ?? (placeholder ? "" : undefined)) : undefined
        }
        {...props}
      >
        {placeholder ? (
          <option value="" disabled>
            {placeholder}
          </option>
        ) : null}
        {options.map((option) => (
          <option key={option.value} value={option.value} disabled={option.disabled}>
            {option.label}
          </option>
        ))}
        {children}
      </select>
    </span>
  );
  return label ? (
    <Field
      density={density}
      label={label}
      htmlFor={controlId}
      hint={hint}
      error={error}
      required={required}
      hintId={hintId}
      errorId={errorId}
    >
      {control}
    </Field>
  ) : (
    withMessage(control, { hint, error, hintId, errorId })
  );
});

export interface CheckboxProps extends ChoiceProps {
  error?: ReactNode;
  /** Shows the mixed state. It does not change the submitted value. */
  indeterminate?: boolean;
}

/** Shows the error after the label, so that it is not a part of the accessible name. */
function withError(control: ReactNode, error: ReactNode, errorId: string) {
  return (
    <>
      {control}
      {error ? (
        <div className="cf-field__error" id={errorId} role="alert">
          {error}
        </div>
      ) : null}
    </>
  );
}

function errorAttributes(error: ReactNode, errorId: string, describedBy: string | undefined) {
  if (!error) return undefined;
  return {
    "aria-invalid": true,
    "aria-describedby": [describedBy, errorId].filter(Boolean).join(" "),
  };
}

export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(function Checkbox(
  { label, children, description, error, size = "md", density, indeterminate, className, ...props },
  ref,
) {
  const errorId = useId();
  const inputProps = { ...props, ...errorAttributes(error, errorId, props["aria-describedby"]) };
  return withError(
    <label
      className={cx("cf-checkbox", className)}
      data-density={density}
      data-size={size}
      data-state={indeterminate ? "indeterminate" : undefined}
      data-disabled={props.disabled || undefined}
    >
      {indeterminate === undefined ? (
        <input ref={ref} type="checkbox" {...inputProps} />
      ) : (
        <MixedInput
          ref={ref}
          indeterminate={indeterminate}
          aria-checked={indeterminate ? "mixed" : undefined}
          {...inputProps}
        />
      )}
      <span className="cf-checkbox__control" aria-hidden="true" />
      <span className="cf-checkbox__content">
        <span className="cf-checkbox__label">{children ?? label}</span>
        {description ? <span className="cf-checkbox__description">{description}</span> : null}
      </span>
    </label>,
    error,
    errorId,
  );
});

export interface SwitchProps extends ChoiceProps {
  error?: ReactNode;
  onCheckedChange?: (checked: boolean) => void;
}

export const Switch = forwardRef<HTMLInputElement, SwitchProps>(function Switch(
  {
    label,
    children,
    description,
    error,
    size = "md",
    density,
    className,
    onChange,
    onCheckedChange,
    ...props
  },
  ref,
) {
  const errorId = useId();
  return withError(
    <label
      className={cx("cf-switch", className)}
      data-density={density}
      data-size={size}
      data-disabled={props.disabled || undefined}
    >
      <input
        ref={ref}
        className="cf-switch__control"
        type="checkbox"
        role="switch"
        onChange={checkedChange(onChange, onCheckedChange)}
        {...props}
        {...errorAttributes(error, errorId, props["aria-describedby"])}
      />
      <span className="cf-switch__track" aria-hidden="true">
        <span className="cf-switch__thumb" />
      </span>
      <span className="cf-switch__content">
        <span className="cf-switch__label">{children ?? label}</span>
        {description ? <span className="cf-switch__description">{description}</span> : null}
      </span>
    </label>,
    error,
    errorId,
  );
});

export interface ProgressProps
  extends Omit<ProgressHTMLAttributes<HTMLProgressElement>, "value">, DensityProps {
  value?: number;
  label?: ReactNode;
  valueLabel?: ReactNode;
  animated?: boolean;
  showValue?: boolean;
}

export const Progress = forwardRef<HTMLProgressElement, ProgressProps>(function Progress(
  {
    value,
    max = 100,
    label,
    valueLabel,
    animated = false,
    showValue = true,
    density,
    className,
    id: providedId,
    ...props
  },
  ref,
) {
  const generatedId = useId();
  const progressId = providedId ?? generatedId;
  const resolvedMax = Number.isFinite(Number(max)) && Number(max) > 0 ? Number(max) : 100;
  const resolvedValue =
    value === undefined || value === null
      ? undefined
      : Math.min(resolvedMax, Math.max(0, Number.isNaN(value) ? 0 : value));
  const automaticLabel =
    resolvedValue === undefined ? "In progress" : `${Math.round((resolvedValue / resolvedMax) * 100)}%`;
  return (
    <div
      className={cx("cf-progress", className)}
      data-density={density}
      data-state={resolvedValue === undefined ? "indeterminate" : "determinate"}
      data-animated={animated || undefined}
    >
      {label || showValue ? (
        <div className="cf-progress__header">
          {label ? (
            <label className="cf-progress__label" htmlFor={progressId}>
              {label}
            </label>
          ) : (
            <span />
          )}
          {showValue ? <span className="cf-progress__value">{valueLabel ?? automaticLabel}</span> : null}
        </div>
      ) : null}
      <progress
        ref={ref}
        className="cf-progress__track"
        id={progressId}
        value={resolvedValue}
        max={resolvedMax}
        {...props}
      >
        {automaticLabel}
      </progress>
    </div>
  );
});

export interface SpinnerProps extends HTMLAttributes<HTMLSpanElement>, DensityProps {
  label?: string;
  size?: Size;
}

export function Spinner({ label = "Loading", size = "md", density, className, ...props }: SpinnerProps) {
  return (
    <span
      className={cx("cf-spinner", className)}
      data-density={density}
      data-size={size}
      role="status"
      {...props}
    >
      <span className="cf-visually-hidden">{label}</span>
    </span>
  );
}

export interface CircularProgressProps extends HTMLAttributes<HTMLSpanElement>, DensityProps {
  value: number;
  max?: number;
  label: string;
  size?: Size;
  animated?: boolean;
  showValue?: boolean;
  formatValue?: (percentage: number, value: number, max: number) => ReactNode;
}

function formatPercentage(percentage: number): string {
  return `${percentage}%`;
}

export function CircularProgress({
  value,
  max = 100,
  label,
  size = "md",
  animated = false,
  showValue = true,
  formatValue = formatPercentage,
  density,
  className,
  "aria-label": ariaLabel,
  ...props
}: CircularProgressProps) {
  const resolvedMax = Number.isFinite(max) && max > 0 ? max : 100;
  const resolvedValue = Math.min(resolvedMax, Math.max(0, Number.isFinite(value) ? value : 0));
  const percentage = Math.round((resolvedValue / resolvedMax) * 100);
  const formattedValue = formatValue(percentage, resolvedValue, resolvedMax);
  return (
    <span
      className={cx("cf-circular-progress", className)}
      data-density={density}
      data-size={size}
      data-animated={animated || undefined}
      role="progressbar"
      aria-label={ariaLabel ?? label}
      aria-valuemin={0}
      aria-valuemax={resolvedMax}
      aria-valuenow={resolvedValue}
      aria-valuetext={
        formatValue !== formatPercentage && typeof formattedValue === "string" ? formattedValue : undefined
      }
      {...props}
    >
      <svg className="cf-circular-progress__graphic" viewBox="0 0 44 44" aria-hidden="true">
        <circle className="cf-circular-progress__track" cx="22" cy="22" r="18" />
        <circle
          className="cf-circular-progress__indicator"
          cx="22"
          cy="22"
          r="18"
          pathLength="100"
          strokeDasharray="100"
          strokeDashoffset={100 - percentage}
        />
      </svg>
      {showValue ? <span className="cf-circular-progress__value">{formattedValue}</span> : null}
    </span>
  );
}

export interface SkeletonProps extends HTMLAttributes<HTMLSpanElement>, DensityProps {
  variant?: "text" | "rectangle" | "circle";
  width?: CSSProperties["width"];
  height?: CSSProperties["height"];
}

export function Skeleton({
  variant = "rectangle",
  width,
  height,
  density,
  className,
  style,
  ...props
}: SkeletonProps) {
  return (
    <span
      className={cx("cf-skeleton", className)}
      data-density={density}
      data-variant={variant}
      aria-hidden="true"
      style={{ width, height, ...style }}
      {...props}
    />
  );
}

export interface SeparatorProps extends HTMLAttributes<HTMLElement>, DensityProps {
  orientation?: "horizontal" | "vertical";
  decorative?: boolean;
}

export function Separator({
  orientation = "horizontal",
  decorative = false,
  density,
  className,
  ...props
}: SeparatorProps) {
  if (orientation === "horizontal") {
    return (
      <hr
        className={cx("cf-separator", className)}
        data-density={density}
        aria-hidden={decorative || undefined}
        {...(props as HTMLAttributes<HTMLHRElement>)}
      />
    );
  }
  return (
    <span
      className={cx("cf-separator", className)}
      data-density={density}
      role={decorative ? "none" : "separator"}
      aria-orientation={decorative ? undefined : "vertical"}
      aria-hidden={decorative || undefined}
      data-orientation="vertical"
      {...props}
    />
  );
}

export interface StepperItem {
  id: string;
  label: ReactNode;
  description?: ReactNode;
  href?: string;
  disabled?: boolean;
  state?: "complete" | "current" | "upcoming" | "error";
}

export interface StepperProps extends HTMLAttributes<HTMLElement>, DensityProps {
  items: readonly StepperItem[];
  currentStep: string;
  label?: string;
  orientation?: "horizontal" | "vertical";
  /** Visually hidden text that announces complete steps, whose check mark is decorative. */
  completeLabel?: string;
  /** Visually hidden text that announces failed steps, whose exclamation mark is decorative. */
  errorLabel?: string;
  onStepChange?: (id: string) => void;
}

export function Stepper({
  items,
  currentStep,
  label = "Progress",
  orientation = "horizontal",
  completeLabel = "Completed",
  errorLabel = "Failed",
  onStepChange,
  density,
  className,
  ...props
}: StepperProps) {
  const currentIndex = Math.max(
    0,
    items.findIndex((item) => item.id === currentStep),
  );
  return (
    <nav
      className={cx("cf-stepper", className)}
      data-density={density}
      aria-label={label}
      data-orientation={orientation}
      {...props}
    >
      <ol className="cf-stepper__list">
        {items.map((item, index) => {
          const state =
            item.state ??
            (index < currentIndex ? "complete" : index === currentIndex ? "current" : "upcoming");
          const stateLabel = state === "complete" ? completeLabel : state === "error" ? errorLabel : "";
          // A failed step can also be the current one.
          const current =
            state === "current" || (state === "error" && item.id === currentStep) ? "step" : undefined;
          const content = (
            <>
              <span className="cf-stepper__indicator" aria-hidden="true">
                {state === "complete" ? "✓" : state === "error" ? "!" : index + 1}
              </span>
              <span className="cf-stepper__label">{item.label}</span>
              {stateLabel ? <span className="cf-visually-hidden"> {stateLabel}</span> : null}
              {item.description ? <span className="cf-stepper__description">{item.description}</span> : null}
            </>
          );
          return (
            <li className="cf-stepper__item" data-state={state} key={item.id}>
              {item.href && !item.disabled ? (
                <a className="cf-stepper__trigger" href={item.href} aria-current={current}>
                  {content}
                </a>
              ) : item.href ? (
                <a className="cf-stepper__trigger" role="link" aria-disabled="true" aria-current={current}>
                  {content}
                </a>
              ) : onStepChange ? (
                <button
                  className="cf-stepper__trigger"
                  type="button"
                  disabled={item.disabled}
                  aria-current={current}
                  onClick={() => onStepChange(item.id)}
                >
                  {content}
                </button>
              ) : (
                <div className="cf-stepper__trigger" aria-current={current}>
                  {content}
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement>, DensityProps {
  tone?: Tone;
  size?: Size;
  variant?: "soft" | "solid" | "outline";
}

export function Badge({
  tone = "neutral",
  size = "md",
  variant = "soft",
  density,
  className,
  ...props
}: BadgeProps) {
  return (
    <span
      className={cx("cf-badge", className)}
      data-density={density}
      data-tone={tone}
      data-size={size}
      data-variant={variant === "soft" ? undefined : variant}
      {...props}
    />
  );
}

export interface TagProps extends HTMLAttributes<HTMLSpanElement>, DensityProps {
  tone?: Tone;
  size?: Size;
  removable?: boolean;
  onRemove?: () => void;
  removeLabel?: string;
}

export function Tag({
  tone = "neutral",
  size = "md",
  removable = false,
  onRemove,
  removeLabel = "Remove",
  density,
  className,
  children,
  ...props
}: TagProps) {
  return (
    <span
      className={cx("cf-tag", className)}
      data-density={density}
      data-tone={tone}
      data-size={size}
      {...props}
    >
      <span className="cf-tag__label">{children}</span>
      {removable ? (
        <button type="button" className="cf-tag__remove" onClick={onRemove} aria-label={removeLabel}>
          ×
        </button>
      ) : null}
    </span>
  );
}

export interface AlertProps extends Omit<HTMLAttributes<HTMLDivElement>, "title">, DensityProps {
  tone?: Tone;
  variant?: "default" | "banner";
  title?: ReactNode;
  icon?: LucideIcon;
  dismissLabel?: string;
  onDismiss?: () => void;
}

export function Alert({
  tone = "info",
  variant = "default",
  title,
  icon,
  dismissLabel = "Dismiss",
  onDismiss,
  density,
  className,
  children,
  ...props
}: AlertProps) {
  return (
    <div
      className={cx("cf-alert", className)}
      data-density={density}
      data-tone={tone}
      data-variant={variant}
      role={tone === "danger" ? "alert" : "status"}
      {...props}
    >
      {icon ? (
        <span className="cf-alert__icon">
          <Icon icon={icon} />
        </span>
      ) : null}
      <div className="cf-alert__content">
        {title ? <div className="cf-alert__title">{title}</div> : null}
        <div className="cf-alert__description">{children}</div>
      </div>
      {onDismiss ? (
        <button type="button" className="cf-alert__dismiss" onClick={onDismiss} aria-label={dismissLabel}>
          <span aria-hidden="true">×</span>
        </button>
      ) : null}
    </div>
  );
}

export type CardPadding = "none" | "sm" | "md" | "lg";

interface CardPresentationProps extends DensityProps {
  variant?: SurfaceVariant;
  padding?: CardPadding;
}

export type CardProps =
  | (CardPresentationProps &
      Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href"> & {
        href: string;
        as?: never;
      })
  | (CardPresentationProps &
      HTMLAttributes<HTMLElement> & {
        href?: undefined;
        as?: "article" | "section" | "div";
      });

function normalizeCardVariant(variant: SurfaceVariant): "default" | "elevated" | "outlined" | "interactive" {
  if (variant === "raised") return "elevated";
  if (variant === "plain" || variant === "muted") return "default";
  return variant;
}

export function Card({
  as = "div",
  href,
  variant = "default",
  padding = "md",
  density,
  className,
  ...props
}: CardProps) {
  const normalizedVariant = normalizeCardVariant(variant);
  if (href) {
    return (
      <a
        {...(props as AnchorHTMLAttributes<HTMLAnchorElement>)}
        href={href}
        className={cx("cf-card", className)}
        data-density={density}
        data-variant={normalizedVariant}
        data-padding={padding}
      />
    );
  }
  const Component = as;
  return (
    <Component
      {...(props as HTMLAttributes<HTMLElement>)}
      className={cx("cf-card", className)}
      data-density={density}
      data-variant={normalizedVariant}
      data-padding={padding}
    />
  );
}

export interface EmptyStateProps extends Omit<HTMLAttributes<HTMLDivElement>, "title">, DensityProps {
  title: ReactNode;
  description?: ReactNode;
  icon?: LucideIcon;
  action?: ReactNode;
}

export function EmptyState({
  title,
  description,
  icon,
  action,
  children,
  density,
  className,
  ...props
}: EmptyStateProps) {
  return (
    <div className={cx("cf-empty-state", className)} data-density={density} {...props}>
      <Icon icon={icon} />
      <h2 className="cf-empty-state__title">{title}</h2>
      {description ? <p className="cf-empty-state__description">{description}</p> : null}
      {children}
      {action ? <div className="cf-empty-state__action">{action}</div> : null}
    </div>
  );
}

export interface PaginationProps extends HTMLAttributes<HTMLElement>, DensityProps {
  page?: number;
  totalPages?: number;
  /** Page links that replace the calculated ones. */
  items?: readonly PaginationItem[];
  getHref?: (page: number) => string;
  siblingCount?: number;
  onPageChange?: (page: number) => void;
  label?: string;
  previousLabel?: string;
  nextLabel?: string;
  /** Word before the number in the accessible name of a page link. */
  pageLabel?: string;
  /** @deprecated Use `page`. */
  currentPage?: number;
  /** @deprecated Use `getHref` or the `href` of the items. */
  previousHref?: string;
  /** @deprecated Use `getHref` or the `href` of the items. */
  nextHref?: string;
}

export function Pagination({
  page = 1,
  currentPage,
  totalPages,
  items: customItems,
  getHref,
  siblingCount,
  previousHref,
  nextHref,
  onPageChange,
  label = "Pagination",
  previousLabel = "Previous",
  nextLabel = "Next",
  pageLabel = "Page",
  density,
  className,
  ...props
}: PaginationProps) {
  const selectedPage = currentPage ?? page;
  const { items, previous, next } = getPagination({
    page: selectedPage,
    totalPages,
    items: customItems,
    siblingCount,
    getHref,
  });
  const item = (
    page: number,
    href: string | undefined,
    content: ReactNode,
    current = false,
    disabled = false,
    accessibleLabel?: string,
  ) =>
    href && !disabled ? (
      <a
        className="cf-pagination__link"
        href={href}
        aria-current={current ? "page" : undefined}
        aria-label={accessibleLabel}
        onClick={
          onPageChange
            ? (event) => {
                const opensElsewhere = event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;
                if (!current && !opensElsewhere) onPageChange(page);
              }
            : undefined
        }
      >
        {content}
      </a>
    ) : (
      <button
        className="cf-pagination__link"
        type="button"
        disabled={disabled}
        onClick={onPageChange && !disabled ? () => onPageChange(page) : undefined}
        aria-current={current ? "page" : undefined}
        aria-label={accessibleLabel}
      >
        {content}
      </button>
    );
  return (
    <nav className={cx("cf-pagination", className)} data-density={density} aria-label={label} {...props}>
      {item(previous.page, previousHref ?? previous.href, previousLabel, false, previous.disabled)}
      {items.map((entry, index) => (
        <Fragment key={entry.page}>
          {index > 0 && entry.page - items[index - 1]!.page > 1 ? (
            <span className="cf-pagination__ellipsis" aria-hidden="true">
              …
            </span>
          ) : null}
          {item(
            entry.page,
            entry.href,
            entry.label ?? entry.page,
            entry.page === selectedPage,
            false,
            entry.label ? undefined : `${pageLabel} ${entry.page}`,
          )}
        </Fragment>
      ))}
      {item(next.page, nextHref ?? next.href, nextLabel, false, next.disabled)}
    </nav>
  );
}

export interface BlueLineProps extends HTMLAttributes<HTMLSpanElement> {
  animate?: boolean;
  rainbow?: boolean;
}

export function BlueLine({ animate = false, rainbow = false, className, ...props }: BlueLineProps) {
  const { children, ...spanProps } = props;
  return (
    <span
      className={cx("cf-blue-line", className)}
      data-animate={animate || undefined}
      data-rainbow={rainbow || undefined}
      {...spanProps}
    >
      <span className="cf-blue-line__content">{children}</span>
    </span>
  );
}

export interface NavbarProps extends HTMLAttributes<HTMLElement>, DensityProps {
  brand?: ReactNode;
  brandLabel?: string;
  homeHref?: string;
  links: readonly LinkItem[];
  actions?: ReactNode;
  menuLabel?: string;
  menuToggleLabel?: string;
  collapseAt?: NavbarCollapseAt;
  menuVariant?: NavbarMenuVariant;
  surface?: NavbarSurface;
  /** Keeps the bar at the top while its parent scrolls. */
  sticky?: boolean;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export function Navbar({
  brand = "cofob",
  brandLabel,
  homeHref = "/",
  links,
  actions,
  menuLabel = "Main navigation",
  menuToggleLabel = "Menu",
  collapseAt = "mobile",
  menuVariant = "floating",
  surface = "solid",
  sticky = false,
  open,
  defaultOpen = false,
  onOpenChange,
  density,
  className,
  ...props
}: NavbarProps) {
  const resolvedOpen = open ?? defaultOpen;
  const navigation = (
    <ul className="cf-navbar__links">
      {links.map((item) => (
        <li key={`${item.href}:${item.label}`}>
          <a
            className="cf-navbar__link"
            href={item.href}
            aria-current={item.current ? "page" : undefined}
            {...externalLinkProps(item.external)}
          >
            {item.label}
          </a>
        </li>
      ))}
    </ul>
  );
  return (
    <nav
      className={cx("cf-navbar", className)}
      data-density={density}
      data-cf-navbar
      data-collapse-at={collapseAt}
      data-menu-variant={menuVariant}
      data-surface={surface}
      data-sticky={sticky || undefined}
      data-state={resolvedOpen ? "open" : "closed"}
      aria-label={menuLabel}
      {...props}
    >
      <a
        className="cf-navbar__brand"
        href={homeHref}
        aria-label={brandLabel ?? (typeof brand === "string" ? `${brand} home` : "Home")}
      >
        {brand}
      </a>
      <details
        className="cf-navbar__mobile"
        data-cf-navbar-disclosure
        open={resolvedOpen || undefined}
        // A server component cannot have a listener.
        onToggle={onOpenChange && ((event) => onOpenChange(event.currentTarget.open))}
      >
        <summary className="cf-navbar__menu-trigger" data-cf-navbar-trigger aria-expanded={resolvedOpen}>
          <span className="cf-navbar__menu-icon" aria-hidden="true" />
          <span className="cf-visually-hidden">{menuToggleLabel}</span>
        </summary>
      </details>
      <div className="cf-navbar__navigation" data-cf-navbar-panel>
        {links.length > 0 ? navigation : null}
        {actions ? <div className="cf-navbar__actions">{actions}</div> : null}
      </div>
    </nav>
  );
}

export interface FooterProps extends HTMLAttributes<HTMLElement>, DensityProps {
  /** Null shows no brand. */
  brand?: ReactNode;
  description?: ReactNode;
  groups?: readonly FooterGroup[];
  legal?: ReactNode;
}

export function Footer({
  brand = "cofob",
  description,
  groups = [],
  legal,
  children,
  density,
  className,
  ...props
}: FooterProps) {
  const hasBrand = Boolean(brand || description || children);
  return (
    <footer className={cx("cf-footer", className)} data-density={density} {...props}>
      {hasBrand || groups.length > 0 ? (
        <div className="cf-footer__main">
          {hasBrand ? (
            <div className="cf-footer__brand">
              {brand ? <strong>{brand}</strong> : null}
              {description ? <p>{description}</p> : null}
              {children}
            </div>
          ) : null}
          {groups.map((group) => (
            <section
              className="cf-footer__group"
              key={group.title}
              aria-labelledby={`footer-${slugId(group.title)}`}
            >
              <h2 id={`footer-${slugId(group.title)}`} className="cf-footer__heading">
                {group.title}
              </h2>
              <ul>
                {group.links.map((item) => (
                  <li key={`${item.href}:${item.label}`}>
                    <a href={item.href} {...externalLinkProps(item.external)}>
                      {item.label}
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      ) : null}
      {legal ? <div className="cf-footer__legal">{legal}</div> : null}
    </footer>
  );
}

export interface ResponsiveImageProps extends Omit<ImgHTMLAttributes<HTMLImageElement>, "src" | "alt"> {
  image: ImageSource;
  darkImage?: ImageSource;
  caption?: ReactNode;
  aspectRatio?: string;
}

export interface AvatarProps extends HTMLAttributes<HTMLSpanElement>, DensityProps {
  image?: ImageSource;
  name: string;
  alt?: string;
  size?: Size;
  loading?: "eager" | "lazy";
  referrerPolicy?: ImgHTMLAttributes<HTMLImageElement>["referrerPolicy"];
  /** Count, or true for a dot. Zero shows nothing. */
  badge?: number | boolean;
  badgeLabel?: string;
}

function avatarInitials(name: string) {
  return name.trim().split(/\s+/).slice(0, 2).map(firstCharacter).join("") || "?";
}

export function Avatar({
  image,
  name,
  alt = image?.alt ?? name,
  size = "md",
  loading = "lazy",
  referrerPolicy = "no-referrer",
  badge,
  badgeLabel,
  density,
  className,
  ...props
}: AvatarProps) {
  const text = getBadgeName(alt, badge, badgeLabel);
  return (
    <span
      className={cx("cf-avatar", className)}
      data-density={density}
      data-size={size}
      data-badge={getBadgeText(badge) ?? undefined}
      role={!image && text ? "img" : undefined}
      aria-label={!image && text ? text : undefined}
      aria-hidden={!text ? true : undefined}
      {...props}
    >
      {image ? (
        <img
          src={image.src}
          alt={text}
          width={image.width}
          height={image.height}
          srcSet={image.srcSet ?? image.srcset}
          sizes={image.sizes}
          loading={loading}
          decoding="async"
          referrerPolicy={referrerPolicy}
        />
      ) : (
        avatarInitials(name)
      )}
    </span>
  );
}

export interface InlineEmojiProps extends Omit<
  ImgHTMLAttributes<HTMLImageElement>,
  "src" | "alt" | "width" | "height" | "srcSet"
> {
  image: ImageSource;
  alt?: string;
  /** Replaces the color of a single-color emoji with the text color. */
  repaint?: boolean;
}

export function InlineEmoji({
  image,
  alt = image.alt,
  repaint = false,
  referrerPolicy = "no-referrer",
  className,
  style,
  ...props
}: InlineEmojiProps) {
  const emoji = (
    <img
      className={repaint ? undefined : cx("cf-inline-emoji", className)}
      style={repaint ? undefined : style}
      src={image.src}
      alt={alt}
      width={image.width}
      height={image.height}
      srcSet={image.srcSet ?? image.srcset}
      sizes={image.sizes}
      loading="lazy"
      decoding="async"
      referrerPolicy={referrerPolicy}
      {...props}
    />
  );
  if (!repaint) return emoji;
  return (
    <span className={cx("cf-inline-emoji", className)} style={style} data-repaint="true">
      {emoji}
    </span>
  );
}

export interface MediaGridProps extends HTMLAttributes<HTMLElement>, DensityProps {
  as?: "ul" | "div";
  /** `tiles` shows equal squares and cuts the edges of the pictures. */
  variant?: "fit" | "tiles";
}

export function MediaGrid({
  as: Component = "ul",
  variant = "fit",
  density,
  className,
  ...props
}: MediaGridProps) {
  return (
    <Component
      className={cx("cf-media-grid", className)}
      data-density={density}
      data-variant={variant === "tiles" ? variant : undefined}
      {...props}
    />
  );
}

export function ResponsiveImage({
  image,
  darkImage,
  caption,
  aspectRatio,
  className,
  style,
  ...props
}: ResponsiveImageProps) {
  const figureStyle = { "--cf-image-aspect": aspectRatio, ...style } as CSSProperties;
  return (
    <figure
      className={cx("cf-responsive-image", className)}
      data-has-dark-image={darkImage ? "true" : undefined}
      style={figureStyle}
    >
      <span className="cf-responsive-image__media">
        <img
          className="cf-responsive-image__light"
          src={image.src}
          alt={image.alt}
          width={image.width}
          height={image.height}
          srcSet={image.srcSet ?? image.srcset}
          sizes={image.sizes}
          loading="lazy"
          decoding="async"
          {...props}
        />
        {darkImage ? (
          <img
            className="cf-responsive-image__dark"
            src={darkImage.src}
            alt={darkImage.alt}
            width={darkImage.width}
            height={darkImage.height}
            srcSet={darkImage.srcSet ?? darkImage.srcset}
            sizes={darkImage.sizes ?? image.sizes}
            loading="lazy"
            decoding="async"
            {...props}
          />
        ) : null}
      </span>
      {caption ? <figcaption>{caption}</figcaption> : null}
    </figure>
  );
}

export interface PostCardProps
  extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href" | "title">, DensityProps {
  post: PostSummary;
  headingLevel?: 2 | 3 | 4;
}

function postImage(post: PostSummary): ImageSource | undefined {
  return post.image ?? post.cover;
}

function postDateTime(post: PostSummary): string | undefined {
  return post.publishedAt ?? post.published;
}

function postDateLabel(post: PostSummary): string | undefined {
  return post.published ?? post.publishedAt;
}

function postUpdatedDateTime(post: PostSummary): string | undefined {
  return post.updatedAt ?? post.updated;
}

function postUpdatedDateLabel(post: PostSummary): string | undefined {
  return post.updated ?? post.updatedAt;
}

function postDescription(post: PostSummary): string | undefined {
  return post.excerpt ?? post.description;
}

function PostImage({
  image,
  className,
  alt = image.alt,
  loading = "lazy",
}: {
  image: ImageSource;
  className: string;
  alt?: string;
  loading?: "eager" | "lazy";
}) {
  return (
    <img
      className={className}
      src={image.src}
      alt={alt}
      width={image.width}
      height={image.height}
      srcSet={image.srcSet ?? image.srcset}
      sizes={image.sizes}
      loading={loading}
      decoding="async"
    />
  );
}

function PostCardBody({ post, headingLevel = 2 }: Pick<PostCardProps, "post" | "headingLevel">) {
  const image = postImage(post);
  const publishedAt = postDateTime(post);
  const published = postDateLabel(post);
  const updatedAt = postUpdatedDateTime(post);
  const updated = postUpdatedDateLabel(post);
  const description = postDescription(post);
  return (
    <>
      {image ? (
        <span className="cf-post-card__media" aria-hidden="true">
          <PostImage image={image} className="cf-post-card__cover" alt="" />
        </span>
      ) : null}
      <div className="cf-post-card__content">
        {published || updated || post.readingTime ? (
          <p className="cf-post-card__meta">
            {published ? (
              <span>
                Published <time dateTime={publishedAt}>{published}</time>
              </span>
            ) : null}
            {updated ? (
              <span>
                Updated <time dateTime={updatedAt}>{updated}</time>
              </span>
            ) : null}
            {post.readingTime ? <span>{post.readingTime}</span> : null}
          </p>
        ) : null}
        <Heading level={headingLevel} className="cf-post-card__title">
          {post.title}
        </Heading>
        {description ? (
          <Text tone="muted" className="cf-post-card__excerpt">
            {description}
          </Text>
        ) : null}
        {post.tags?.length ? (
          <div className="cf-post-card__tags" aria-label="Tags">
            {post.tags.map((tag, tagIndex) => (
              <span className="cf-tag" key={`${tag}:${tagIndex}`}>
                {tag}
              </span>
            ))}
          </div>
        ) : null}
      </div>
    </>
  );
}

export function PostCard({ post, headingLevel = 2, density, className, ...props }: PostCardProps) {
  return (
    <a
      className={cx("cf-post-card", className)}
      data-density={density}
      href={post.href}
      aria-label={post.title}
      {...props}
    >
      <PostCardBody post={post} headingLevel={headingLevel} />
    </a>
  );
}

export interface LatestPostCardProps
  extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href" | "title">, DensityProps {
  post: PostSummary;
  headingLevel?: 2 | 3 | 4;
  eyebrow?: ReactNode;
}

export function LatestPostCard({
  post,
  headingLevel = 2,
  eyebrow = "Latest post",
  density,
  className,
  ...props
}: LatestPostCardProps) {
  const image = postImage(post);
  const publishedAt = postDateTime(post);
  const published = postDateLabel(post);
  const updatedAt = postUpdatedDateTime(post);
  const updated = postUpdatedDateLabel(post);
  const description = postDescription(post);
  return (
    <a
      className={cx("cf-latest-post-card", className)}
      data-density={density}
      href={post.href}
      aria-label={post.title}
      {...props}
    >
      <div className="cf-latest-post-card__content">
        <p className="cf-latest-post-card__eyebrow">{eyebrow}</p>
        <Heading level={headingLevel} className="cf-latest-post-card__title">
          {post.title}
        </Heading>
        {description ? <p className="cf-latest-post-card__description">{description}</p> : null}
        {published || updated || post.readingTime ? (
          <p className="cf-latest-post-card__meta">
            {published ? (
              <span>
                Published <time dateTime={publishedAt}>{published}</time>
              </span>
            ) : null}
            {published && (updated || post.readingTime) ? (
              <span className="cf-post-meta__separator" aria-hidden="true">
                ·
              </span>
            ) : null}
            {updated ? (
              <span>
                Updated <time dateTime={updatedAt}>{updated}</time>
              </span>
            ) : null}
            {updated && post.readingTime ? (
              <span className="cf-post-meta__separator" aria-hidden="true">
                ·
              </span>
            ) : null}
            {post.readingTime}
          </p>
        ) : null}
        <span className="cf-link" aria-hidden="true">
          Read article <span aria-hidden="true">→</span>
        </span>
      </div>
      {image ? <PostImage image={image} className="cf-latest-post-card__image" loading="eager" /> : null}
    </a>
  );
}

export interface SearchResultCardProps extends Omit<PostCardProps, "post">, DensityProps {
  result: PostSummary;
  query?: string;
}

function highlightText(value: string, query: string | undefined): ReactNode {
  return splitHighlight(value, query).map((part, index) =>
    part.match ? <mark key={index}>{part.value}</mark> : part.value,
  );
}

export function SearchResultCard({
  result,
  query,
  headingLevel = 2,
  density,
  className,
  ...props
}: SearchResultCardProps) {
  const publishedAt = postDateTime(result);
  const published = postDateLabel(result);
  const updatedAt = postUpdatedDateTime(result);
  const updated = postUpdatedDateLabel(result);
  const description = postDescription(result);
  return (
    <a
      className={cx("cf-search-result-card", className)}
      data-density={density}
      href={result.href}
      aria-label={result.title}
      data-query={query || undefined}
      {...props}
    >
      {published || updated || result.readingTime ? (
        <p className="cf-search-result-card__meta">
          {published ? (
            <span>
              Published <time dateTime={publishedAt}>{published}</time>
            </span>
          ) : null}
          {published && (updated || result.readingTime) ? (
            <span className="cf-post-meta__separator" aria-hidden="true">
              ·
            </span>
          ) : null}
          {updated ? (
            <span>
              Updated <time dateTime={updatedAt}>{updated}</time>
            </span>
          ) : null}
          {updated && result.readingTime ? (
            <span className="cf-post-meta__separator" aria-hidden="true">
              ·
            </span>
          ) : null}
          {result.readingTime}
        </p>
      ) : null}
      <Heading level={headingLevel} className="cf-search-result-card__title">
        {highlightText(result.title, query)}
      </Heading>
      {description ? (
        <p className="cf-search-result-card__description">{highlightText(description, query)}</p>
      ) : null}
      {result.tags?.length ? (
        <div className="cf-search-result-card__tags" aria-label="Tags">
          {result.tags.map((tag, tagIndex) => (
            <span className="cf-tag" key={`${tag}:${tagIndex}`}>
              {highlightText(tag, query)}
            </span>
          ))}
        </div>
      ) : null}
    </a>
  );
}

export interface ChatThreadProps extends HTMLAttributes<HTMLOListElement>, DensityProps {
  messages: readonly ChatMessage[];
  /** Messages that show the name and the avatar. Screen readers always get the name. */
  authors?: "all" | "others" | "none";
  /** ID of the first new message. A line is above it, and the thread opens there. */
  unreadFrom?: string;
  /** IDs of the selected messages. Each message then has a checkbox. */
  selected?: readonly string[];
  onSelectedChange?: (selected: string[]) => void;
  /** Arrow keys move the focus from message to message. The actions show for the message with the pointer or the focus. */
  focusableMessages?: boolean;
  /** Runs near the first message. Set it while there are older messages, and add them at the start. */
  onLoadOlder?: () => void;
  /** Runs near the last message. Set it while there are later messages, and add them at the end. */
  onLoadNewer?: () => void;
  /** Shows a button that goes to the end, and runs before that. Show the last messages here if they are not in the list. */
  onJumpToEnd?: () => void;
  label?: string;
  /** Locale of the dates and times. */
  locale?: string;
  /** IANA time zone of the dates and times. */
  timeZone?: string;
  /** Replaces the text of a date separator. The keys are days, such as `2026-07-19`. */
  dateLabels?: Readonly<Record<string, string>>;
  /** Names of the people who type now. Pass an empty list when nobody types. */
  typing?: readonly string[];
  /** Adds a retry button to failed messages. */
  onRetry?: (message: ChatMessage) => void;
  /** Limits the height, keeps the end of the thread in view, and counts new messages below the view. */
  scrollable?: boolean;
  /** Fills a container with a height, such as a Panel, and scrolls as with `scrollable`. */
  fullHeight?: boolean;
  /** Content next to each message, such as a button that opens a menu. */
  actions?: (message: ChatMessage) => ReactNode;
  labels?: Partial<ChatThreadLabels>;
}

function MessageText({ message }: { message: ChatMessage }) {
  // Content can have paragraphs and components, which HTML does not allow in a span. A link stays in the line.
  const Root = typeof message.body === "object" && !message.link ? "div" : "span";
  return <Root className="cf-chat__text">{message.body ?? message.text}</Root>;
}

export const ChatThread = forwardRef<HTMLOListElement, ChatThreadProps>(function ChatThread(
  {
    messages,
    authors = "all",
    unreadFrom,
    selected,
    onSelectedChange,
    focusableMessages = false,
    onLoadOlder,
    onLoadNewer,
    onJumpToEnd,
    label = "Conversation",
    locale = "en",
    timeZone = "UTC",
    dateLabels,
    typing,
    onRetry,
    scrollable = false,
    fullHeight = false,
    actions,
    labels,
    density,
    className,
    ...props
  },
  ref,
) {
  const scrolls = scrollable || fullHeight;
  const texts = { ...defaultChatThreadLabels, ...labels };
  const rows = getChatRows(messages, { locale, timeZone, dateLabels });
  return (
    <ol
      ref={ref}
      className={cx("cf-chat-thread", className)}
      data-density={density}
      aria-label={label}
      data-focusable-messages={focusableMessages || undefined}
      data-has-older={onLoadOlder ? true : undefined}
      data-has-newer={onLoadNewer ? true : undefined}
      data-scrollable={scrolls || undefined}
      data-full-height={fullHeight || undefined}
      tabIndex={scrolls ? 0 : undefined}
      {...props}
    >
      {messages.map((message, index) => {
        const { groupStart, groupEnd, date, time } = rows[index]!;
        const timestamp = time ? (
          <time className="cf-chat__timestamp" dateTime={message.dateTime ?? time}>
            {time}
          </time>
        ) : null;
        const showAuthor = authors === "all" || (authors === "others" && !message.own);
        const edited = message.edited ? <span className="cf-chat__edited">{texts.edited}</span> : null;
        return (
          <Fragment key={message.id}>
            {date ? (
              <li className="cf-chat__date">
                <time dateTime={date.day}>{date.label}</time>
              </li>
            ) : null}
            {message.id === unreadFrom ? <li className="cf-chat__unread">{texts.newMessages}</li> : null}
            {message.variant === "event" ? (
              <li className="cf-chat__event" data-message-id={message.id}>
                {message.body ?? message.text}
              </li>
            ) : (
              <li
                className="cf-chat__row"
                data-message-id={message.id}
                data-variant={message.variant === "plain" ? "plain" : undefined}
                data-own={message.own || undefined}
                data-group-start={groupStart || undefined}
                data-group-end={groupEnd || undefined}
                // The row takes the focus when its retry button disappears.
                tabIndex={focusableMessages || (message.status && onRetry) ? -1 : undefined}
              >
                {selected ? (
                  <label className="cf-chat__select">
                    <input
                      type="checkbox"
                      className="cf-checkbox"
                      aria-label={[`${texts.select}: ${message.author}`, time].filter(Boolean).join(", ")}
                      checked={selected.includes(message.id)}
                      onChange={(event) =>
                        onSelectedChange?.(
                          event.currentTarget.checked
                            ? [...selected, message.id]
                            : selected.filter((id) => id !== message.id),
                        )
                      }
                    />
                  </label>
                ) : null}
                {!showAuthor ? null : message.avatar ? (
                  <PostImage image={message.avatar} className="cf-chat__avatar" alt="" />
                ) : (
                  <span className="cf-chat__avatar" aria-hidden="true">
                    {avatarInitials(message.author)}
                  </span>
                )}
                <div className="cf-chat__message">
                  <div className="cf-chat__bubble">
                    {groupStart && showAuthor ? (
                      <p className="cf-chat__author">
                        <strong>{message.author}</strong>
                      </p>
                    ) : null}
                    {groupStart && showAuthor ? null : (
                      <span className="cf-visually-hidden">{message.author}: </span>
                    )}
                    {(message.body ?? message.text) ? <MessageText message={message} /> : null}
                    {message.link ? (
                      <>
                        {message.body !== undefined || message.text ? <br /> : null}
                        <a
                          className="cf-link"
                          href={message.link}
                          target={message.linkExternal ? "_blank" : undefined}
                          rel={message.linkExternal ? "noopener noreferrer" : undefined}
                        >
                          {message.linkLabel ?? message.link}
                        </a>
                      </>
                    ) : null}
                    {message.status || edited ? (
                      <div className="cf-chat__meta">
                        {edited}
                        {timestamp}
                        {message.status ? (
                          <span
                            className="cf-chat__status"
                            data-status={message.status}
                            aria-live={
                              message.status === "sent" || message.status === "read" ? "off" : "polite"
                            }
                          >
                            {texts[message.status]}
                          </span>
                        ) : null}
                        {message.status === "failed" && onRetry ? (
                          <button
                            type="button"
                            className="cf-chat__retry"
                            onClick={(event) => {
                              event.currentTarget.closest("li")?.focus({ preventScroll: true });
                              onRetry(message);
                            }}
                          >
                            {texts.retry}
                          </button>
                        ) : null}
                      </div>
                    ) : (
                      timestamp
                    )}
                  </div>
                  {actions ? <div className="cf-chat__actions">{actions(message)}</div> : null}
                </div>
              </li>
            )}
          </Fragment>
        );
      })}
      {typing ? (
        <li className="cf-chat__typing" aria-live="polite" aria-atomic="true">
          {typing.length > 0 ? (
            <>
              <span className="cf-chat__typing-dots" aria-hidden="true">
                <span />
              </span>
              <span>{texts.typing(typing)}</span>
            </>
          ) : null}
        </li>
      ) : null}
      {scrolls ? (
        <ChatScroll
          label={texts.newMessages}
          endLabel={texts.latest}
          onLoadOlder={onLoadOlder}
          onLoadNewer={onLoadNewer}
          onJumpToEnd={onJumpToEnd}
        />
      ) : null}
    </ol>
  );
});

export interface StickerProps extends HTMLAttributes<HTMLSpanElement>, DensityProps {
  tone?: Tone;
  rotation?: -6 | -3 | 0 | 3 | 6;
}

export function Sticker({
  tone = "accent",
  rotation = -3,
  density,
  className,
  style,
  ...props
}: StickerProps) {
  return (
    <span
      className={cx("cf-sticker", className)}
      data-density={density}
      data-tone={tone}
      style={{ "--cf-sticker-rotation": `${rotation}deg`, ...style } as CSSProperties}
      {...props}
    />
  );
}

export { MessageQuote } from "./message-quote.js";
export type { MessageQuoteProps } from "./message-quote.js";
export { LinkPreview } from "./link-preview.js";
export type { LinkPreviewProps } from "./link-preview.js";
export { AttachmentList } from "./attachment-list.js";
export type { AttachmentListProps } from "./attachment-list.js";
export { Swatch } from "./swatch.js";
export type { SwatchProps } from "./swatch.js";
export { ActionBar, PageLinks } from "./page-parts.js";
export type { ActionBarProps, PageLink, PageLinksProps } from "./page-parts.js";
export { FieldLayout, FieldRow } from "./field-layout.js";
export type { FieldLayoutProps, FieldRowProps } from "./field-layout.js";
