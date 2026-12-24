"use client";

export { CodeBlock, TerminalCodeBlock } from "./code-block.js";
export type { CodeBlockProps, TerminalCodeBlockProps } from "./code-block.js";
export { SegmentedControl } from "./segmented-control.js";
export type { SegmentedControlOption, SegmentedControlProps } from "./segmented-control.js";
export { CheckboxGroup } from "./checkbox-group.js";
export type { CheckboxGroupProps, CheckboxOption } from "./checkbox-group.js";
export { NumberField } from "./number-field.js";
export type { NumberFieldProps } from "./number-field.js";
export { CopyButton } from "./copy-button.js";
export type { CopyButtonProps } from "./copy-button.js";
export { TableOfContents } from "./table-of-contents.js";
export type { TableOfContentsItem, TableOfContentsProps } from "./table-of-contents.js";
export { CommandPalette } from "./command-palette.js";
export type {
  CommandGroup,
  CommandItem,
  CommandPaletteProps,
  CommandSelectEvent,
} from "./command-palette.js";

export type { CodeBlockFile } from "@cofob/design-system-css";
export { PasswordInput } from "./password-input.js";
export type { PasswordInputProps } from "./password-input.js";
export { SearchField } from "./search-field.js";
export type { SearchFieldProps } from "./search-field.js";
export { TagsInput } from "./tags-input.js";
export type { TagsInputProps } from "./tags-input.js";
export type { ComboboxLabels, ComboboxOption, TagsInputLabels } from "@cofob/design-system-css";
export { Form } from "./form.js";
export type { FormProps } from "./form.js";
export {
  Checkbox,
  DateField,
  Fieldset,
  Select,
  Switch,
  Textarea,
  TextField,
  TimeField,
} from "./form-fields.js";
export { ToggleGroup } from "./toggle-group.js";
export type { ToggleGroupItem, ToggleGroupProps } from "./toggle-group.js";
import { FileListItem } from "./file-list.js";
import { useFormError } from "./form-errors.js";
export { TableSortHeader } from "./table-sort.js";
export type { TableSortHeaderProps } from "./table-sort.js";
export { TableCheckbox, TableSelection } from "./table-selection.js";
export type { TableCheckboxProps, TableSelectionProps } from "./table-selection.js";
export { UptimeBar } from "./uptime-bar.js";
export type { UptimeBarProps, UptimePeriod } from "./uptime-bar.js";
export { RelativeTime } from "./relative-time.js";
export type { RelativeTimeProps } from "./relative-time.js";
export { Disclosure } from "./disclosure.js";
export type { DisclosureProps } from "./disclosure.js";
export { Lightbox } from "./lightbox.js";
export type { LightboxProps } from "./lightbox.js";
export { Sidebar } from "./sidebar.js";
export type { SidebarGroup, SidebarLink, SidebarProps } from "./sidebar.js";
export { TabNav } from "./tab-nav.js";
export type { TabNavProps } from "./tab-nav.js";
export { useMediaQuery } from "./media-query.js";
export { ConfirmDialog } from "./confirm-dialog.js";
export type { ConfirmDialogProps } from "./confirm-dialog.js";
export { useConfirm } from "./use-confirm.js";
export type { ConfirmOptions } from "@cofob/design-system-css";
export { MessageComposer } from "./message-composer.js";
export type { MessageComposerProps } from "./message-composer.js";
export { usePolling } from "./polling.js";
export type { UsePollingOptions, UsePollingResult } from "./polling.js";

import {
  Children,
  createContext,
  forwardRef,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import type {
  ButtonHTMLAttributes,
  ChangeEventHandler,
  CSSProperties,
  DialogHTMLAttributes,
  ForwardedRef,
  HTMLAttributes,
  InputHTMLAttributes,
  AudioHTMLAttributes,
  KeyboardEvent as ReactKeyboardEvent,
  ReactElement,
  ReactNode,
  VideoHTMLAttributes,
} from "react";
import { createPortal } from "react-dom";
import {
  ANIMATED_STICKERS_ATTRIBUTE,
  comboboxLabels,
  createAnimatedStickerController,
  createOptionsLoader,
  createScrollFocusController,
  createTabsSync,
  createThemeController,
  createToastFunction,
  createToastLayer,
  createTooltipController,
  defaultFileUploadLabels,
  getAnimatedStickersEnabled,
  getWaveformPath,
  groupComboboxOptions,
  revealTab,
  setAnimatedStickersEnabled,
  subscribeAnimatedStickersEnabled,
  THEME_STORAGE_KEY,
  waveformViewBox,
  type TabsSync,
  type ToastLayer,
} from "@cofob/design-system-css";
import type {
  ComboboxLabels,
  ComboboxOption,
  OptionsLoader,
  OptionsLoadState,
} from "@cofob/design-system-css";
import type { FileUploadLabels, FileUploadState } from "@cofob/design-system-css";
import type {
  AccordionItem,
  AnimatedStickerModel,
  DensityProps,
  ResolvedTheme,
  Size,
  TabItem,
  ThemePreference,
  ToastChanges,
  ToastFunction,
  ToastInput,
  ToastRecord,
} from "./types.js";
import { ChipsControl } from "./chips.js";
import {
  isToastHeld,
  useControllableState,
  useFormReset,
  useMergedRef,
  useValueCommit,
} from "./client-utils.js";
import { Trigger, useModalDialog } from "./modal-dialog.js";
import { useFloatingPositioning, usePopoverElement } from "./popover-element.js";
import { cx } from "./utils.js";

function setForwardedRef<T>(ref: ForwardedRef<T>, value: T | null): void {
  if (typeof ref === "function") ref(value);
  else if (ref) ref.current = value;
}

export interface AnimatedStickerProps extends Omit<
  HTMLAttributes<HTMLSpanElement>,
  "children" | "dangerouslySetInnerHTML"
> {
  sticker: AnimatedStickerModel;
  alt: string;
  playback?: "auto" | "static";
  preload?: VideoHTMLAttributes<HTMLVideoElement>["preload"];
}

/**
 * Plays a converted Telegram sticker over its server-rendered first frame.
 * Never pass unsanitized user SVG as skeletonSvg.
 */
export const AnimatedSticker = forwardRef<HTMLSpanElement, AnimatedStickerProps>(function AnimatedSticker(
  { sticker, alt, playback = "auto", preload = "metadata", className, ...props },
  forwardedRef,
) {
  const rootRef = useRef<HTMLSpanElement | null>(null);
  const setRoot = useCallback(
    (node: HTMLSpanElement | null) => {
      rootRef.current = node;
      setForwardedRef(forwardedRef, node);
    },
    [forwardedRef],
  );

  useEffect(() => {
    if (!rootRef.current) return;
    const controller = createAnimatedStickerController(rootRef.current);
    return () => controller.destroy();
  }, [playback, sticker.src]);

  return (
    <span
      {...props}
      ref={setRoot}
      className={cx("cf-animated-sticker", className)}
      data-cf-animated-sticker
      data-cf-animated-sticker-managed="true"
      data-playback={playback}
      data-state={playback === "static" ? "static" : "loading"}
      role="img"
      aria-label={alt}
    >
      {sticker.skeletonSvg ? (
        <span
          className="cf-animated-sticker__skeleton"
          aria-hidden="true"
          dangerouslySetInnerHTML={{ __html: sticker.skeletonSvg }}
        />
      ) : (
        <span className="cf-animated-sticker__skeleton" aria-hidden="true">
          <img
            src={sticker.firstFrameSrc}
            alt=""
            width={sticker.width}
            height={sticker.height}
            decoding="async"
          />
        </span>
      )}
      {playback === "auto" ? (
        <video
          data-cf-animated-sticker-video
          data-cf-animated-sticker-src={sticker.src}
          width={sticker.width}
          height={sticker.height}
          muted
          loop
          playsInline
          preload={preload}
          aria-hidden="true"
          tabIndex={-1}
        />
      ) : null}
    </span>
  );
});

export interface AnimatedEmojiProps extends Omit<AnimatedStickerProps, "sticker"> {
  emoji: AnimatedStickerModel;
  /** Replaces the color of a single-color emoji with the text color. */
  repaint?: boolean;
}

/** An AnimatedSticker with the size of the text around it. */
export const AnimatedEmoji = forwardRef<HTMLSpanElement, AnimatedEmojiProps>(function AnimatedEmoji(
  { emoji, alt, repaint = false, playback = "auto", preload = "metadata", className, ...props },
  ref,
) {
  return (
    <AnimatedSticker
      aria-hidden={alt === "" ? true : undefined}
      {...props}
      ref={ref}
      className={cx("cf-animated-emoji", className)}
      data-repaint={repaint ? "true" : undefined}
      sticker={emoji}
      alt={alt}
      playback={playback}
      preload={preload}
    />
  );
});

export interface AnimatedStickerToggleProps
  extends
    Omit<InputHTMLAttributes<HTMLInputElement>, "checked" | "defaultChecked" | "children" | "size" | "type">,
    DensityProps {
  enabled?: boolean;
  defaultEnabled?: boolean;
  label?: ReactNode;
  description?: ReactNode;
  size?: Size;
  onEnabledChange?: (enabled: boolean) => void;
}

/** Controls the document-wide animated sticker flag. Static SVG/WebP stickers are unaffected. */
export const AnimatedStickerToggle = forwardRef<HTMLInputElement, AnimatedStickerToggleProps>(
  function AnimatedStickerToggle(
    {
      enabled,
      defaultEnabled = true,
      label = "Animated stickers",
      description,
      size = "md",
      density,
      className,
      disabled,
      onChange,
      onEnabledChange,
      ...props
    },
    ref,
  ) {
    const [uncontrolledEnabled, setUncontrolledEnabled] = useState(defaultEnabled);
    const controlled = enabled !== undefined;
    const currentEnabled = enabled ?? uncontrolledEnabled;
    const initialEnabled = useRef(currentEnabled);

    useEffect(() => {
      const preferenceRoot = document.documentElement;
      getAnimatedStickersEnabled(preferenceRoot);
      if (controlled || !preferenceRoot.hasAttribute(ANIMATED_STICKERS_ATTRIBUTE)) {
        setAnimatedStickersEnabled(initialEnabled.current, preferenceRoot);
      }
      return subscribeAnimatedStickersEnabled((nextEnabled) => {
        if (!controlled) setUncontrolledEnabled(nextEnabled);
      }, preferenceRoot);
      // The initial global contract is established once; controlled updates are synchronized below.
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useEffect(() => {
      if (controlled) setAnimatedStickersEnabled(currentEnabled);
    }, [controlled, currentEnabled]);

    return (
      <label
        className={cx("cf-switch", "cf-animated-sticker-toggle", className)}
        data-density={density}
        data-cf-animated-sticker-toggle-root
        data-size={size}
        data-state={currentEnabled ? "checked" : "unchecked"}
        data-disabled={disabled || undefined}
      >
        <input
          {...props}
          ref={ref}
          className="cf-switch__control"
          type="checkbox"
          role="switch"
          checked={currentEnabled}
          disabled={disabled}
          aria-checked={currentEnabled}
          data-cf-animated-sticker-toggle
          data-cf-animated-sticker-toggle-managed="true"
          onChange={(event) => {
            onChange?.(event);
            if (event.defaultPrevented) return;
            const nextEnabled = event.currentTarget.checked;
            if (!controlled) setUncontrolledEnabled(nextEnabled);
            if (nextEnabled !== currentEnabled) onEnabledChange?.(nextEnabled);
            setAnimatedStickersEnabled(nextEnabled);
          }}
        />
        <span className="cf-switch__track" aria-hidden="true">
          <span className="cf-switch__thumb" />
        </span>
        <span className="cf-switch__content">
          <span className="cf-switch__label">{label}</span>
          {description ? <span className="cf-switch__description">{description}</span> : null}
        </span>
      </label>
    );
  },
);

interface ThemeContextValue {
  preference: ThemePreference;
  resolvedTheme: ResolvedTheme;
  setPreference: (preference: ThemePreference) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export interface ThemeProviderProps {
  children: ReactNode;
  preference?: ThemePreference;
  defaultPreference?: ThemePreference;
  onPreferenceChange?: (preference: ThemePreference) => void;
  storageKey?: string;
}

export function ThemeProvider({
  children,
  preference,
  defaultPreference = "system",
  onPreferenceChange,
  storageKey = THEME_STORAGE_KEY,
}: ThemeProviderProps) {
  const startingRef = useRef(false);
  const [currentPreference, setCurrentPreference] = useControllableState({
    value: preference,
    defaultValue: defaultPreference,
    onChange: (next: ThemePreference) => {
      // The stored theme at the start is not a change.
      if (!startingRef.current) onPreferenceChange?.(next);
    },
  });
  const initialPreference = preference ?? defaultPreference;
  const [resolvedTheme, setResolvedTheme] = useState<ResolvedTheme>(() =>
    initialPreference === "dark" ? "dark" : "light",
  );
  const controllerRef = useRef<ReturnType<typeof createThemeController> | null>(null);
  const controlledRef = useRef(preference !== undefined);
  const setCurrentPreferenceRef = useRef(setCurrentPreference);

  useEffect(() => {
    setCurrentPreferenceRef.current = setCurrentPreference;
  }, [setCurrentPreference]);

  useEffect(() => {
    const controller = createThemeController({
      root: document.documentElement,
      storageKey,
      defaultPreference: currentPreference,
      // A controlled preference is persisted, but neither storage nor another tab may override it.
      ...(controlledRef.current
        ? {
            storage: {
              getItem: () => null,
              setItem: (key: string, value: string) => window.localStorage.setItem(key, value),
            },
          }
        : {}),
    });
    controllerRef.current = controller;
    if (controlledRef.current) controller.setPreference(currentPreference);
    startingRef.current = true;
    const unsubscribe = controller.subscribe((state) => {
      if (!controlledRef.current) setCurrentPreferenceRef.current(state.preference);
      setResolvedTheme(state.resolvedTheme);
    });
    startingRef.current = false;
    return () => {
      unsubscribe();
      controller.destroy();
      controllerRef.current = null;
    };
    // The controller is intentionally recreated only when its storage contract changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storageKey]);

  useEffect(() => {
    const controller = controllerRef.current;
    if (controlledRef.current && controller && controller.getPreference() !== currentPreference) {
      controller.setPreference(currentPreference);
    }
  }, [currentPreference]);

  const setPreference = useCallback(
    (next: ThemePreference) => {
      // The uncontrolled controller reports back through its subscription; a controlled parent decides.
      if (!controlledRef.current && controllerRef.current) controllerRef.current.setPreference(next);
      else setCurrentPreference(next);
    },
    [setCurrentPreference],
  );

  const context = useMemo<ThemeContextValue>(
    () => ({
      preference: currentPreference,
      resolvedTheme,
      setPreference,
    }),
    [currentPreference, resolvedTheme, setPreference],
  );

  return <ThemeContext.Provider value={context}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const context = useContext(ThemeContext);
  if (!context) throw new Error("useTheme must be used inside ThemeProvider");
  return context;
}

export interface ThemeToggleProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "onChange">, DensityProps {
  cycle?: readonly ThemePreference[];
  labels?: Partial<Record<ThemePreference, string>>;
}

const defaultThemeLabels: Record<ThemePreference, string> = {
  system: "System theme",
  light: "Light theme",
  dark: "Dark theme",
};

export const ThemeToggle = forwardRef<HTMLButtonElement, ThemeToggleProps>(function ThemeToggle(
  {
    cycle = ["system", "light", "dark"],
    labels: customLabels,
    density,
    className,
    onClick,
    type = "button",
    "aria-label": ariaLabel,
    ...props
  },
  ref,
) {
  const { preference, resolvedTheme, setPreference } = useTheme();
  const labels = { ...defaultThemeLabels, ...customLabels };
  const index = cycle.indexOf(preference);
  // A preference outside the cycle must still lead to a visible change.
  const next =
    (index < 0 ? cycle.find((option) => option !== resolvedTheme) : cycle[(index + 1) % cycle.length]) ??
    cycle[0] ??
    "system";
  return (
    <button
      {...props}
      ref={ref}
      type={type}
      className={cx("cf-theme-toggle", className)}
      data-density={density}
      data-preference={preference}
      data-theme={resolvedTheme}
      aria-label={ariaLabel ?? `${labels[preference]}. Switch to ${labels[next]}.`}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) setPreference(next);
      }}
    >
      <span className="cf-theme-toggle__icon" aria-hidden="true" data-cf-theme-icon data-icon={preference} />
      <span
        className="cf-theme-toggle__label"
        aria-hidden="true"
        data-cf-theme-label
        data-label-system={labels.system}
        data-label-light={labels.light}
        data-label-dark={labels.dark}
      />
    </button>
  );
});

export interface ComboboxProps extends Omit<HTMLAttributes<HTMLDivElement>, "onChange">, DensityProps {
  label: ReactNode;
  /** With `loadOptions`, the options for empty text. */
  options?: readonly ComboboxOption[];
  /** Loads the options while the user types. */
  loadOptions?: (query: string, signal: AbortSignal) => Promise<readonly ComboboxOption[]>;
  multiple?: false;
  value?: string;
  defaultValue?: string;
  inputValue?: string;
  defaultInputValue?: string;
  name?: string;
  placeholder?: string;
  hint?: ReactNode;
  disabled?: boolean;
  required?: boolean;
  clearable?: boolean;
  noResultsLabel?: string;
  labels?: Partial<ComboboxLabels>;
  inputProps?: Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "defaultValue" | "name">;
  onValueChange?: (value: string, option: ComboboxOption) => void;
  onInputValueChange?: (value: string) => void;
}

export interface ComboboxMultipleProps extends Omit<
  ComboboxProps,
  "multiple" | "value" | "defaultValue" | "onValueChange"
> {
  multiple: true;
  value?: readonly string[];
  defaultValue?: readonly string[];
  onValueChange?: (value: string[], options: ComboboxOption[]) => void;
}

const noOptions: readonly ComboboxOption[] = [];
const noValues: readonly string[] = [];

/** Scrolls only the listbox, so highlighting an option never moves the page. */
function revealOption(option: HTMLElement | null): void {
  const listbox = option?.closest<HTMLElement>("[role='listbox']");
  if (!option || !listbox) return;
  const bottom = option.offsetTop + option.offsetHeight;
  if (option.offsetTop < listbox.scrollTop) listbox.scrollTop = option.offsetTop;
  else if (bottom > listbox.scrollTop + listbox.clientHeight)
    listbox.scrollTop = bottom - listbox.clientHeight;
}

export const Combobox = forwardRef<HTMLInputElement, ComboboxProps | ComboboxMultipleProps>(function Combobox(
  {
    label,
    options = [],
    loadOptions,
    multiple = false,
    value: controlledValue,
    defaultValue = multiple ? [] : "",
    inputValue: controlledInputValue,
    defaultInputValue,
    name,
    placeholder,
    hint,
    disabled = false,
    required = false,
    clearable = false,
    noResultsLabel = "No results found",
    labels,
    inputProps,
    onValueChange,
    onInputValueChange,
    density,
    className,
    onBlur,
    ...props
  },
  forwardedRef,
) {
  const [value, setValue] = useControllableState<string | readonly string[]>({
    value: controlledValue,
    defaultValue,
  });
  const values = typeof value === "string" ? noValues : value;
  const report = onValueChange as
    ((value: string | string[], option: ComboboxOption | ComboboxOption[]) => void) | undefined;
  const [loaded, setLoaded] = useState<{ state: OptionsLoadState; options: readonly ComboboxOption[] }>({
    state: "idle",
    options: noOptions,
  });
  // Selected options keep their labels when other options replace them.
  const [chosen, setChosen] = useState(noOptions);
  const available = loadOptions && loaded.state !== "idle" ? loaded.options : options;
  const findOption = (search: string) =>
    [available, options, chosen].flat().find((option) => option.value === search);
  const selectedOption = multiple
    ? undefined
    : loadOptions
      ? findOption(value as string)
      : options.find((option) => option.value === value);
  const [query, setQuery] = useControllableState({
    value: controlledInputValue,
    defaultValue: defaultInputValue ?? selectedOption?.label ?? "",
    onChange: onInputValueChange,
  });
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const generatedId = useId().replaceAll(":", "");
  const inputId = inputProps?.id ?? `cf-combobox-${generatedId}`;
  const listboxId = `${inputId}-listbox`;
  const labelId = `${inputId}-label`;
  const formError = useFormError(name);
  const formErrorId = formError ? `${inputId}-error` : undefined;
  const hintId = hint && !formError ? `${inputId}-hint` : undefined;
  const inputRef = useRef<HTMLInputElement | null>(null);
  const activeOptionRef = useRef<HTMLDivElement | null>(null);
  const syncedValueRef = useRef(value);
  const [initialValue] = useState(value);
  const loadOptionsRef = useRef(loadOptions);
  const loaderRef = useRef<OptionsLoader | null>(null);
  const silentFocusRef = useRef(false);
  const [notice, setNotice] = useState("");
  const texts = { ...comboboxLabels, ...labels };
  const filteredOptions = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase();
    if (!normalized || selectedOption?.label === query || available !== options) return available;
    return available.filter((option) =>
      `${option.label} ${option.description ?? ""}`.toLocaleLowerCase().includes(normalized),
    );
  }, [available, options, query, selectedOption?.label]);
  const optionGroups = useMemo(() => groupComboboxOptions(filteredOptions), [filteredOptions]);
  const enabledOptions = optionGroups.flatMap((group) => group.options).filter((option) => !option.disabled);
  const activeOption = enabledOptions[Math.min(activeIndex, Math.max(0, enabledOptions.length - 1))];

  // Before the first search there can be no options to show.
  const expanded = open && !(loadOptions && loaded.state === "idle" && options.length === 0);
  const searching = query.trim() !== "" && query !== selectedOption?.label;
  const message =
    loaded.state === "loading" ? texts.loading : loaded.state === "error" ? texts.loadError : noResultsLabel;
  const status =
    notice ||
    (expanded && searching
      ? filteredOptions.length > 0
        ? texts.results(filteredOptions.length)
        : message
      : "");

  useEffect(() => {
    loadOptionsRef.current = loadOptions;
  });
  useEffect(() => {
    const loader = createOptionsLoader<ComboboxOption>({
      load: async (text, signal) => (await loadOptionsRef.current?.(text, signal)) ?? [],
      onChange: (state, nextOptions) => {
        setLoaded({ state, options: nextOptions });
        setActiveIndex(0);
      },
    });
    loaderRef.current = loader;
    return () => loader.destroy();
  }, []);
  const search = (text: string) => {
    if (loadOptions) loaderRef.current?.search(text);
  };

  const selectedLabel = selectedOption?.label ?? "";
  const labelledRef = useRef(selectedLabel !== "");
  useEffect(() => {
    // The options can come later than the value.
    const isLate = selectedLabel !== "" && !labelledRef.current && query === "";
    const isNew = syncedValueRef.current !== value;
    if (isNew || selectedLabel !== "") labelledRef.current = selectedLabel !== "";
    if (multiple || (!isNew && !isLate)) return;
    syncedValueRef.current = value;
    setQuery(selectedLabel);
  }, [multiple, query, selectedLabel, setQuery, value]);
  useEffect(() => {
    if (open) revealOption(activeOptionRef.current);
  }, [activeOption?.value, open]);
  const changeValues = (next: readonly string[], announcement: string) => {
    setValue(next);
    setNotice(announcement);
    report?.(
      [...next],
      next.map((entry) => findOption(entry) ?? { value: entry, label: entry }),
    );
  };
  const labelOf = (entry: string) => findOption(entry)?.label ?? entry;
  const removeValue = (entry: string) =>
    changeValues(
      values.filter((candidate) => candidate !== entry),
      texts.removed(labelOf(entry)),
    );
  const focusInput = () => {
    silentFocusRef.current = true;
    inputRef.current?.focus();
    silentFocusRef.current = false;
  };
  const clear = () => {
    setQuery("");
    search("");
    setOpen(false);
    focusInput();
    if (multiple) {
      if (values.length > 0) changeValues([], texts.removed(values.map(labelOf).join(", ")));
    } else if (value !== "") {
      setValue("");
      report?.("", { value: "", label: "" });
    }
  };
  useFormReset(inputRef, () => {
    setNotice("");
    search("");
    if (multiple) {
      const initialValues = initialValue as readonly string[];
      setOpen(false);
      setQuery(defaultInputValue ?? "");
      if (initialValues.length !== values.length || initialValues.some((entry) => !values.includes(entry)))
        changeValues(initialValues, "");
      return;
    }
    const initialOption = options.find((option) => option.value === initialValue);
    setOpen(false);
    setValue(initialValue);
    if (controlledValue === undefined || initialValue === value) {
      syncedValueRef.current = initialValue;
      setQuery(defaultInputValue ?? initialOption?.label ?? "");
    } else {
      // A controlled parent may refuse the value; the text follows only once it is accepted.
      setQuery(selectedLabel);
    }
    if (initialValue !== value)
      report?.(initialValue as string, initialOption ?? { value: initialValue as string, label: "" });
  });

  const choose = (option: ComboboxOption) => {
    if (option.disabled) return;
    if (loadOptions || multiple)
      setChosen((current) => [...current.filter((entry) => entry.value !== option.value), option]);
    if (multiple) {
      if (values.includes(option.value)) removeValue(option.value);
      else changeValues([...values, option.value], texts.added(option.label));
      setQuery("");
      search("");
      // The list shows all options again.
      const all = groupComboboxOptions(options).flatMap((group) => group.options);
      setActiveIndex(
        Math.max(
          0,
          all.filter((entry) => !entry.disabled).findIndex((entry) => entry.value === option.value),
        ),
      );
      return;
    }
    setValue(option.value);
    // A controlled parent may refuse the value; its text follows only once the value is accepted.
    if (controlledValue === undefined || option.value === value) setQuery(option.label);
    setOpen(false);
    report?.(option.value, option);
  };
  const openAtSelection = (fallback: "first" | "last" = "first") => {
    if (loaded.state === "error") search(query);
    const selectedIndex = selectedOption
      ? enabledOptions.findIndex((option) => option.value === selectedOption.value)
      : -1;
    setActiveIndex(selectedIndex >= 0 ? selectedIndex : fallback === "first" ? 0 : enabledOptions.length - 1);
    setOpen(true);
  };
  const move = (offset: number) => {
    if (enabledOptions.length === 0) return;
    setOpen(true);
    setActiveIndex((current) => {
      const next = current + offset;
      return ((next % enabledOptions.length) + enabledOptions.length) % enabledOptions.length;
    });
  };

  const renderOption = (option: ComboboxOption) => {
    const enabledIndex = enabledOptions.indexOf(option);
    const active = enabledIndex >= 0 && option === activeOption;
    return (
      <div
        className="cf-combobox__option"
        ref={active ? activeOptionRef : undefined}
        id={`${listboxId}-${available.indexOf(option)}`}
        role="option"
        aria-selected={multiple ? values.includes(option.value) : option.value === value}
        aria-disabled={option.disabled || undefined}
        data-active={active || undefined}
        key={option.value}
        onClick={() => choose(option)}
        onPointerMove={() => {
          if (enabledIndex >= 0) setActiveIndex(enabledIndex);
        }}
      >
        <span>{option.label}</span>
        {option.description ? (
          <span className="cf-combobox__option-description">{option.description}</span>
        ) : null}
      </div>
    );
  };
  const locked = disabled || Boolean(inputProps?.readOnly);
  const input = (
    <input
      {...inputProps}
      ref={(node) => {
        inputRef.current = node;
        setForwardedRef(forwardedRef, node);
      }}
      id={inputId}
      className={cx(multiple ? "cf-chips__input" : "cf-input", "cf-combobox__input", inputProps?.className)}
      role="combobox"
      autoComplete="off"
      aria-autocomplete="list"
      aria-controls={listboxId}
      aria-expanded={expanded}
      aria-activedescendant={
        expanded && activeOption ? `${listboxId}-${available.indexOf(activeOption)}` : undefined
      }
      aria-invalid={Boolean(formError) || inputProps?.["aria-invalid"]}
      aria-describedby={
        [inputProps?.["aria-describedby"], formErrorId ?? hintId].filter(Boolean).join(" ") || undefined
      }
      data-cf-field-name={name}
      placeholder={placeholder}
      value={query}
      disabled={disabled}
      // With several values the input holds only the search text, so the chips satisfy `required`.
      required={required && values.length === 0}
      aria-required={(multiple && required) || undefined}
      onFocus={(event) => {
        inputProps?.onFocus?.(event);
        if (!event.defaultPrevented && !disabled && !silentFocusRef.current) openAtSelection();
      }}
      onClick={(event) => {
        inputProps?.onClick?.(event);
        if (!event.defaultPrevented && !open) openAtSelection();
      }}
      onChange={(event) => {
        inputProps?.onChange?.(event);
        if (event.defaultPrevented) return;
        const nextQuery = event.currentTarget.value;
        setNotice("");
        setQuery(nextQuery);
        search(nextQuery);
        if (!multiple && nextQuery === "" && value !== "" && !options.some((option) => option.value === "")) {
          setValue("");
          report?.("", { value: "", label: "" });
        }
        setActiveIndex(0);
        setOpen(true);
      }}
      onKeyDown={(event) => {
        inputProps?.onKeyDown?.(event);
        if (event.defaultPrevented) return;
        // Enter and arrows belong to the IME while it composes text.
        if (event.nativeEvent.isComposing || event.keyCode === 229) return;
        if (event.key === "ArrowDown" || event.key === "ArrowUp") {
          event.preventDefault();
          if (open) move(event.key === "ArrowDown" ? 1 : -1);
          else openAtSelection(event.key === "ArrowDown" ? "first" : "last");
        } else if (event.key === "Home" && expanded) {
          event.preventDefault();
          setActiveIndex(0);
        } else if (event.key === "End" && expanded) {
          event.preventDefault();
          setActiveIndex(Math.max(0, enabledOptions.length - 1));
        } else if (event.key === "Enter" && expanded && activeOption) {
          event.preventDefault();
          choose(activeOption);
        } else if (event.key === "Enter" && expanded && loaded.state === "loading") {
          // The user waits for the options, not for the form.
          event.preventDefault();
        } else if (event.key === "Escape" && expanded) {
          event.preventDefault();
          setOpen(false);
        } else if (event.key === "Tab") {
          setOpen(false);
        } else if (event.key === "Backspace" && query === "" && !locked && !event.repeat) {
          const last = values.at(-1);
          if (last !== undefined) removeValue(last);
        }
      }}
    />
  );
  const clearId = `${inputId}-clear`;
  const clearButton =
    clearable && !locked && (query !== "" || value.length > 0) ? (
      <button
        type="button"
        className="cf-combobox__clear"
        id={clearId}
        aria-label={texts.clear}
        aria-labelledby={`${clearId} ${labelId}`}
        onClick={clear}
      >
        ×
      </button>
    ) : null;

  return (
    <div
      className={cx("cf-combobox", className)}
      data-density={density}
      data-state={expanded ? "open" : "closed"}
      data-value={(!multiple && (value as string)) || undefined}
      {...props}
      onBlur={(event) => {
        onBlur?.(event);
        if (event.defaultPrevented || event.currentTarget.contains(event.relatedTarget)) return;
        setOpen(false);
        if (multiple ? query !== "" : value !== "" && selectedOption && query !== selectedOption.label) {
          setQuery(selectedLabel);
          search("");
        }
      }}
    >
      <label className="cf-combobox__label" id={labelId} htmlFor={inputId}>
        {label}
      </label>
      {multiple ? (
        <ChipsControl
          className="cf-combobox__input-wrap cf-chips"
          items={values.map((entry) => ({ value: entry, label: labelOf(entry) }))}
          labelId={labelId}
          removeLabel={texts.remove}
          disabled={locked}
          onRemove={(entry) => {
            setOpen(false);
            removeValue(entry);
          }}
          focusInput={focusInput}
        >
          {input}
          {clearButton}
        </ChipsControl>
      ) : (
        <div className="cf-combobox__input-wrap">
          {input}
          {clearButton}
        </div>
      )}
      {name
        ? (typeof value === "string" ? [value] : value).map((entry) => (
            <input
              type="hidden"
              name={name}
              value={entry}
              disabled={disabled}
              key={multiple ? entry : "value"}
            />
          ))
        : null}
      {formError ? (
        <div className="cf-field__error" id={formErrorId} role="alert">
          {formError}
        </div>
      ) : hint ? (
        <div className="cf-combobox__hint" id={hintId}>
          {hint}
        </div>
      ) : null}
      <div
        className="cf-combobox__listbox"
        id={listboxId}
        role="listbox"
        aria-labelledby={labelId}
        aria-multiselectable={multiple || undefined}
        hidden={!expanded}
        // Keep focus in the input while the listbox is clicked or its scrollbar is dragged.
        onMouseDown={(event) => event.preventDefault()}
      >
        {filteredOptions.length > 0 ? (
          optionGroups.map((group, index) => {
            if (group.label === undefined) return group.options.map(renderOption);
            const headingId = `${listboxId}-group-${index}`;
            return (
              <div className="cf-combobox__group" role="group" aria-labelledby={headingId} key={headingId}>
                <div className="cf-combobox__group-label" id={headingId}>
                  {group.label}
                </div>
                {group.options.map(renderOption)}
              </div>
            );
          })
        ) : (
          // A listbox must contain an option.
          <div className="cf-combobox__empty" role="option" aria-disabled="true" aria-selected="false">
            {message}
          </div>
        )}
      </div>
      <span className="cf-visually-hidden" aria-live="polite">
        {status}
      </span>
    </div>
  );
});

export interface DialogProps
  extends Omit<DialogHTMLAttributes<HTMLDialogElement>, "open" | "title">, DensityProps {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  trigger?: ReactNode;
  triggerLabel?: string;
  title: ReactNode;
  description?: ReactNode;
  footer?: ReactNode;
  closeLabel?: string;
  size?: Size;
  fullScreenOnMobile?: boolean;
}

export const Dialog = forwardRef<HTMLDialogElement, DialogProps>(function Dialog(
  {
    open: controlledOpen,
    defaultOpen = false,
    onOpenChange,
    trigger,
    triggerLabel,
    title,
    description,
    footer,
    closeLabel = "Close dialog",
    size = "md",
    fullScreenOnMobile = false,
    id: providedId,
    density,
    className,
    children,
    onCancel,
    onClose,
    onClick,
    ...props
  },
  forwardedRef,
) {
  const [open, setOpen] = useControllableState({
    value: controlledOpen,
    defaultValue: defaultOpen,
    onChange: onOpenChange,
  });
  const { setDialog, setTriggerElement, handleCancel, handleClose, handleClick } = useModalDialog(
    open,
    setOpen,
    forwardedRef,
  );
  const bodyRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const controller = bodyRef.current && createScrollFocusController(bodyRef.current);
    return () => controller?.destroy();
  }, []);
  const generatedDialogId = useId();
  const titleId = useId();
  const descriptionId = useId();
  const dialogId = providedId ?? generatedDialogId;

  return (
    <>
      {trigger ? (
        <Trigger
          trigger={trigger}
          className="cf-dialog__trigger"
          label={triggerLabel}
          defaultLabel="Open dialog"
          controls={dialogId}
          expanded={open}
          hasPopup="dialog"
          setTriggerElement={setTriggerElement}
          onPress={() => setOpen(true)}
        />
      ) : null}
      <dialog
        ref={setDialog}
        id={dialogId}
        className={cx("cf-dialog", className)}
        data-density={density}
        data-state={open ? "open" : "closed"}
        data-size={size}
        data-full-screen-on-mobile={fullScreenOnMobile || undefined}
        aria-labelledby={titleId}
        aria-describedby={description ? descriptionId : undefined}
        onCancel={(event) => {
          onCancel?.(event);
          handleCancel(event);
        }}
        onClose={(event) => {
          onClose?.(event);
          handleClose(event);
        }}
        onClick={(event) => {
          onClick?.(event);
          handleClick(event);
        }}
        {...props}
      >
        <div className="cf-dialog__surface">
          <header className="cf-dialog__header">
            <div>
              <h2 className="cf-dialog__title" id={titleId}>
                {title}
              </h2>
              {description ? (
                <p className="cf-dialog__description" id={descriptionId}>
                  {description}
                </p>
              ) : null}
            </div>
            <button
              type="button"
              className="cf-dialog__close"
              aria-label={closeLabel}
              onClick={() => setOpen(false)}
            >
              <span aria-hidden="true">×</span>
            </button>
          </header>
          <div ref={bodyRef} className="cf-dialog__body">
            {children}
          </div>
          {footer ? <footer className="cf-dialog__footer">{footer}</footer> : null}
        </div>
      </dialog>
    </>
  );
});

export interface DrawerProps
  extends Omit<DialogHTMLAttributes<HTMLDialogElement>, "open" | "title">, DensityProps {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  trigger?: ReactNode;
  triggerLabel?: string;
  title: ReactNode;
  description?: ReactNode;
  footer?: ReactNode;
  closeLabel?: string;
  side?: "left" | "right" | "top" | "bottom";
}

export const Drawer = forwardRef<HTMLDialogElement, DrawerProps>(function Drawer(
  {
    open: controlledOpen,
    defaultOpen = false,
    onOpenChange,
    trigger,
    triggerLabel,
    title,
    description,
    footer,
    closeLabel = "Close drawer",
    side = "right",
    id: providedId,
    density,
    className,
    children,
    onCancel,
    onClose,
    onClick,
    ...props
  },
  forwardedRef,
) {
  const [open, setOpen] = useControllableState({
    value: controlledOpen,
    defaultValue: defaultOpen,
    onChange: onOpenChange,
  });
  const {
    setDialog: setDrawer,
    setTriggerElement,
    handleCancel,
    handleClose,
    handleClick,
  } = useModalDialog(open, setOpen, forwardedRef);
  const generatedId = useId();
  const titleId = useId();
  const descriptionId = useId();
  const drawerId = providedId ?? generatedId;

  return (
    <>
      {trigger ? (
        <Trigger
          trigger={trigger}
          className="cf-drawer__trigger"
          label={triggerLabel}
          defaultLabel="Open drawer"
          controls={drawerId}
          expanded={open}
          hasPopup="dialog"
          setTriggerElement={setTriggerElement}
          onPress={() => setOpen(true)}
        />
      ) : null}
      <dialog
        ref={setDrawer}
        id={drawerId}
        className={cx("cf-drawer", className)}
        data-density={density}
        data-state={open ? "open" : "closed"}
        data-side={side}
        aria-labelledby={titleId}
        aria-describedby={description ? descriptionId : undefined}
        onCancel={(event) => {
          onCancel?.(event);
          handleCancel(event);
        }}
        onClose={(event) => {
          onClose?.(event);
          handleClose(event);
        }}
        onClick={(event) => {
          onClick?.(event);
          handleClick(event);
        }}
        {...props}
      >
        <div className="cf-drawer__surface">
          <header className="cf-drawer__header">
            <div>
              <h2 className="cf-drawer__title" id={titleId}>
                {title}
              </h2>
              {description ? (
                <p className="cf-drawer__description" id={descriptionId}>
                  {description}
                </p>
              ) : null}
            </div>
            <button
              type="button"
              className="cf-drawer__close"
              aria-label={closeLabel}
              onClick={() => setOpen(false)}
            >
              <span aria-hidden="true">×</span>
            </button>
          </header>
          <div className="cf-drawer__body">{children}</div>
          {footer ? <footer className="cf-drawer__footer">{footer}</footer> : null}
        </div>
      </dialog>
    </>
  );
});

function acceptsFile(file: File, accept: string | undefined): boolean {
  if (!accept) return true;
  return accept.split(",").some((entry) => {
    const rule = entry.trim().toLocaleLowerCase();
    if (!rule) return false;
    if (rule === "*" || rule === "*/*") return true;
    if (rule.startsWith(".")) return file.name.toLocaleLowerCase().endsWith(rule);
    if (rule.endsWith("/*")) return file.type.toLocaleLowerCase().startsWith(rule.slice(0, -1));
    return file.type.toLocaleLowerCase() === rule;
  });
}

/** Mirrors the visible selection into the native input so forms submit exactly the listed files. */
function writeInputFiles(input: HTMLInputElement | null, files: readonly File[]): void {
  if (!input) return;
  if (typeof DataTransfer === "undefined") {
    input.value = "";
    return;
  }
  const transfer = new DataTransfer();
  for (const file of files) transfer.items.add(file);
  input.files = transfer.files;
}

export interface FileUploadProps extends Omit<HTMLAttributes<HTMLDivElement>, "onChange">, DensityProps {
  label: ReactNode;
  files?: readonly File[];
  defaultFiles?: readonly File[];
  name?: string;
  accept?: string;
  multiple?: boolean;
  disabled?: boolean;
  required?: boolean;
  maxFiles?: number;
  maxSize?: number;
  prompt?: ReactNode;
  hint?: ReactNode;
  /** Error of the whole field, for example from a server. */
  error?: ReactNode;
  /** Shows a small preview of each image. */
  thumbnails?: boolean;
  /** Returns the upload state of a file. The component does not upload. */
  getFileState?: (file: File) => FileUploadState | undefined;
  /** Adds a retry button to each file with an error. */
  onRetry?: (file: File) => void;
  removeLabel?: (file: File) => string;
  labels?: Partial<FileUploadLabels>;
  onFilesChange?: (files: readonly File[]) => void;
  inputProps?: Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "name" | "accept" | "multiple">;
}

export function FileUpload({
  label,
  files: controlledFiles,
  defaultFiles = [],
  name,
  accept,
  multiple = false,
  disabled = false,
  required = false,
  maxFiles = multiple ? Number.POSITIVE_INFINITY : 1,
  maxSize,
  prompt = "Choose files or drag them here",
  hint,
  error: ownError,
  thumbnails = false,
  getFileState,
  onRetry,
  removeLabel = (file) => `Remove ${file.name}`,
  labels: ownLabels,
  onFilesChange,
  inputProps,
  density,
  className,
  onDragEnter,
  onDragOver,
  onDragLeave,
  onDrop,
  onPaste,
  ...props
}: FileUploadProps) {
  const labels = { ...defaultFileUploadLabels, ...ownLabels };
  const fieldError = useFormError(name, ownError);
  const [files, setFiles] = useControllableState<readonly File[]>({
    value: controlledFiles,
    defaultValue: defaultFiles,
    onChange: onFilesChange,
  });
  const [dragging, setDragging] = useState(false);
  const [selectionError, setError] = useState("");
  const error = selectionError || fieldError;
  const inputRef = useRef<HTMLInputElement>(null);
  const generatedId = useId().replaceAll(":", "");
  const inputId = inputProps?.id ?? `cf-file-upload-${generatedId}`;
  const errorId = `${inputId}-error`;

  useEffect(() => writeInputFiles(inputRef.current, files), [files]);
  const [initialFiles] = useState(files);
  useFormReset(inputRef, () => {
    if (files.length > 0 || initialFiles.length > 0) setFiles(initialFiles);
    setError("");
    // A controlled parent may refuse the initial files; an accepted change is written by the effect.
    writeInputFiles(inputRef.current, controlledFiles ?? initialFiles);
  });

  const addFiles = (incoming: readonly File[]) => {
    if (incoming.length === 0) return;
    const accepted = incoming.filter(
      (file) => acceptsFile(file, accept) && (!maxSize || file.size <= maxSize),
    );
    const rejectedCount = incoming.length - accepted.length;
    const next = (multiple ? [...files, ...accepted] : accepted.slice(0, 1)).slice(0, maxFiles);
    if (accepted.length > 0) setFiles(next);
    setError(
      rejectedCount > 0
        ? labels.rejected(rejectedCount)
        : incoming.length > accepted.length ||
            next.length < (multiple ? files.length + accepted.length : accepted.length)
          ? labels.limit
          : "",
    );
  };
  /** A form sees a drop, a paste, and a removal like a choice in the file dialog. */
  const notifyForm = () => inputRef.current?.dispatchEvent(new Event("input", { bubbles: true }));

  return (
    <div
      className={cx("cf-file-upload", className)}
      data-density={density}
      data-disabled={disabled || undefined}
      data-invalid={Boolean(fieldError) || undefined}
      onDragEnter={(event) => {
        onDragEnter?.(event);
        if (event.defaultPrevented) return;
        event.preventDefault();
        if (!disabled) setDragging(true);
      }}
      onDragOver={(event) => {
        onDragOver?.(event);
        if (!event.defaultPrevented) event.preventDefault();
      }}
      onDragLeave={(event) => {
        onDragLeave?.(event);
        if (event.defaultPrevented) return;
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragging(false);
      }}
      onDrop={(event) => {
        onDrop?.(event);
        if (event.defaultPrevented) return;
        event.preventDefault();
        setDragging(false);
        if (disabled) return;
        addFiles(Array.from(event.dataTransfer.files));
        notifyForm();
      }}
      onPaste={(event) => {
        onPaste?.(event);
        const pasted = Array.from(event.clipboardData.files);
        if (event.defaultPrevented || disabled || pasted.length === 0) return;
        event.preventDefault();
        addFiles(pasted);
        notifyForm();
      }}
      {...props}
    >
      <label className="cf-file-upload__label" htmlFor={inputId}>
        {label}
      </label>
      <label className="cf-file-upload__dropzone" data-dragging={dragging || undefined} htmlFor={inputId}>
        <input
          {...inputProps}
          ref={inputRef}
          className={cx("cf-file-upload__input", inputProps?.className)}
          id={inputId}
          type="file"
          name={name}
          accept={accept}
          multiple={multiple}
          disabled={disabled}
          required={required && files.length === 0}
          aria-invalid={Boolean(fieldError) || inputProps?.["aria-invalid"]}
          aria-describedby={
            [inputProps?.["aria-describedby"], error ? errorId : undefined].filter(Boolean).join(" ") ||
            undefined
          }
          onChange={(event) => {
            inputProps?.onChange?.(event);
            if (!event.defaultPrevented) addFiles(Array.from(event.currentTarget.files ?? []));
            // Drop rejected or refused files; the effect above writes the accepted selection.
            writeInputFiles(event.currentTarget, files);
          }}
        />
        <span className="cf-file-upload__prompt">{prompt}</span>
        {hint ? <span className="cf-file-upload__hint">{hint}</span> : null}
      </label>
      {error ? (
        <div className="cf-field__error" id={errorId} role="alert">
          {error}
        </div>
      ) : null}
      {files.length > 0 ? (
        <ul className="cf-file-upload__files" aria-label={labels.files}>
          {files.map((file, index) => (
            <FileListItem
              key={`${file.name}-${file.lastModified}-${index}`}
              file={file}
              state={getFileState?.(file)}
              labels={labels}
              removeLabel={removeLabel(file)}
              thumbnails={thumbnails}
              disabled={disabled}
              onRemove={() => {
                setFiles(files.filter((_, fileIndex) => fileIndex !== index));
                setError("");
                notifyForm();
                // The pressed button is about to disappear; keep the keyboard position in the field.
                inputRef.current?.focus();
              }}
              onRetry={
                onRetry &&
                (() => {
                  inputRef.current?.focus();
                  onRetry(file);
                })
              }
            />
          ))}
        </ul>
      ) : null}
    </div>
  );
}

export interface SliderProps
  extends
    Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "value" | "defaultValue" | "size" | "onChange">,
    DensityProps {
  label: ReactNode;
  value?: number;
  defaultValue?: number;
  showValue?: boolean;
  /** Shows the label, the track, and the value in one line. */
  layout?: "stacked" | "inline";
  hint?: ReactNode;
  formatValue?: (value: number) => ReactNode;
  onValueChange?: (value: number) => void;
  /** Receives the number once at the end of a change: a drag or a key press. It follows `onValueChange`. */
  onValueCommit?: (value: number) => void;
  onChange?: ChangeEventHandler<HTMLInputElement>;
  containerClassName?: string;
}

/** Matches how a native range input clamps an out-of-range value. */
function clampToRange(value: number, min: number | string, max: number | string): number {
  return Math.max(Number(min), Math.min(value, Number(max)));
}

export const Slider = forwardRef<HTMLInputElement, SliderProps>(function Slider(
  {
    label,
    value: controlledValue,
    defaultValue = 0,
    min = 0,
    max = 100,
    step = 1,
    showValue = true,
    layout = "stacked",
    hint,
    formatValue,
    onValueChange,
    onValueCommit,
    onChange,
    containerClassName,
    density,
    className,
    id,
    name,
    "aria-describedby": ariaDescribedBy,
    ...props
  },
  forwardedRef,
) {
  const [value, setValue] = useControllableState({
    value: controlledValue,
    defaultValue,
    onChange: onValueChange,
  });
  const generatedId = useId().replaceAll(":", "");
  const inputId = id ?? `cf-slider-${generatedId}`;
  const formError = useFormError(name);
  const formErrorId = formError ? `${inputId}-error` : undefined;
  const hintId = hint && !formError ? `${inputId}-hint` : undefined;
  const inputRef = useRef<HTMLInputElement | null>(null);
  const setInput = useCallback(
    (node: HTMLInputElement | null) => {
      inputRef.current = node;
      setForwardedRef(forwardedRef, node);
    },
    [forwardedRef],
  );
  const [initialValue] = useState(value);
  const commits = useValueCommit(inputRef, onValueCommit);
  useFormReset(inputRef, () => {
    commits.change(value, initialValue);
    setValue(initialValue);
    commits.commit();
  });
  const currentValue = clampToRange(value, min, max);
  const formattedValue = formatValue ? formatValue(currentValue) : String(currentValue);
  return (
    <div className={cx("cf-slider", containerClassName)} data-density={density} data-layout={layout}>
      <div className="cf-slider__header">
        <label className="cf-slider__label" htmlFor={inputId}>
          {label}
        </label>
        {showValue ? (
          <output className="cf-slider__value" htmlFor={inputId}>
            {formattedValue}
          </output>
        ) : null}
      </div>
      <input
        aria-valuetext={formatValue && typeof formattedValue === "string" ? formattedValue : undefined}
        {...props}
        ref={setInput}
        className={cx("cf-slider__control", className)}
        id={inputId}
        name={name}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-invalid={Boolean(formError) || props["aria-invalid"]}
        aria-describedby={[ariaDescribedBy, formErrorId ?? hintId].filter(Boolean).join(" ") || undefined}
        onChange={(event) => {
          onChange?.(event);
          if (event.defaultPrevented) return;
          commits.change(value, event.currentTarget.valueAsNumber);
          setValue(event.currentTarget.valueAsNumber);
        }}
      />
      {formError ? (
        <div className="cf-field__error" id={formErrorId} role="alert">
          {formError}
        </div>
      ) : hint ? (
        <div className="cf-slider__hint" id={hintId}>
          {hint}
        </div>
      ) : null}
    </div>
  );
});

export interface AudioPlayerLabels {
  play: string;
  pause: string;
  timeline: string;
  mute: string;
  unmute: string;
  volume: string;
}

export interface AudioPlayerProps extends HTMLAttributes<HTMLDivElement>, DensityProps {
  src: string;
  durationHint?: number;
  /** Levels from 0 to 1. They replace the line, and the volume is not shown. */
  waveform?: readonly number[];
  disabled?: boolean;
  labels?: Partial<AudioPlayerLabels>;
  audioProps?: Omit<AudioHTMLAttributes<HTMLAudioElement>, "src" | "controls">;
}

type AudioRangeStyle = CSSProperties & { "--cf-audio-progress": string };

function finiteAudioDuration(value: number): number {
  return Number.isFinite(value) && value > 0 ? value : 0;
}

function formatAudioTime(value: number): string {
  const total = Math.max(0, Math.floor(Number.isFinite(value) ? value : 0));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = String(total % 60).padStart(2, "0");
  return hours > 0 ? `${hours}:${String(minutes).padStart(2, "0")}:${seconds}` : `${minutes}:${seconds}`;
}

export function AudioPlayer({
  src,
  durationHint = 0,
  waveform,
  disabled = false,
  labels,
  audioProps,
  density,
  className,
  ...props
}: AudioPlayerProps) {
  const copy: AudioPlayerLabels = {
    play: labels?.play ?? "Play audio",
    pause: labels?.pause ?? "Pause audio",
    timeline: labels?.timeline ?? "Playback position",
    mute: labels?.mute ?? "Mute audio",
    unmute: labels?.unmute ?? "Unmute audio",
    volume: labels?.volume ?? "Volume",
  };
  const audioRef = useRef<HTMLAudioElement>(null);
  const previousVolumeRef = useRef(1);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(durationHint);
  const [muted, setMuted] = useState(Boolean(audioProps?.muted));
  const [playing, setPlaying] = useState(false);
  const [volume, setVolume] = useState(1);
  const resolvedDuration = finiteAudioDuration(duration) || finiteAudioDuration(durationHint);
  const timelineMax = Math.max(resolvedDuration, 0.01);
  const timelineValue = Math.min(currentTime, timelineMax);
  const timelineProgress = resolvedDuration > 0 ? (timelineValue / resolvedDuration) * 100 : 0;
  // Live streams and unloaded media have no duration, but still report elapsed time.
  const elapsedTime = resolvedDuration > 0 ? timelineValue : currentTime;
  const volumeProgress = muted ? 0 : volume * 100;

  const syncMedia = (audio: HTMLAudioElement) => {
    setCurrentTime(audio.currentTime);
    setMuted(audio.muted);
    setPlaying(!audio.paused);
    setVolume(audio.volume);
    setDuration(finiteAudioDuration(audio.duration));
  };
  // Metadata or autoplay events may have fired before hydration attached the handlers below.
  useEffect(() => {
    if (audioRef.current) syncMedia(audioRef.current);
  }, []);
  const syncDuration = () => {
    const audio = audioRef.current;
    if (audio) setDuration(finiteAudioDuration(audio.duration) || finiteAudioDuration(durationHint));
  };
  const togglePlayback = async () => {
    const audio = audioRef.current;
    if (!audio || disabled) return;
    if (!audio.paused) {
      audio.pause();
      return;
    }
    try {
      await audio.play();
    } catch {
      setPlaying(false);
    }
  };
  const seek = (nextTime: number) => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.currentTime = nextTime;
    setCurrentTime(nextTime);
  };
  const changeVolume = (nextVolume: number) => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = nextVolume;
    audio.muted = nextVolume === 0;
    if (nextVolume > 0) previousVolumeRef.current = nextVolume;
    setVolume(nextVolume);
    setMuted(nextVolume === 0);
  };
  const toggleMute = () => {
    const audio = audioRef.current;
    if (!audio || disabled) return;
    if (audio.muted || volume === 0) {
      const restored = audio.volume || previousVolumeRef.current || 1;
      audio.muted = false;
      audio.volume = restored;
      setVolume(restored);
      setMuted(false);
    } else {
      previousVolumeRef.current = volume;
      audio.muted = true;
      setMuted(true);
    }
  };

  return (
    <div
      className={cx("cf-audio-player", className)}
      data-density={density}
      data-state={playing ? "playing" : "paused"}
      data-muted={muted || volume === 0}
      data-waveform={waveform ? true : undefined}
      data-cf-audio-player-managed="true"
      {...props}
    >
      <audio
        {...audioProps}
        ref={audioRef}
        src={src}
        preload={audioProps?.preload ?? "metadata"}
        onDurationChange={(event) => {
          audioProps?.onDurationChange?.(event);
          if (!event.defaultPrevented) syncDuration();
        }}
        onLoadedMetadata={(event) => {
          audioProps?.onLoadedMetadata?.(event);
          if (!event.defaultPrevented) syncDuration();
        }}
        onEnded={(event) => {
          audioProps?.onEnded?.(event);
          setPlaying(false);
        }}
        onPause={(event) => {
          audioProps?.onPause?.(event);
          setPlaying(false);
        }}
        onPlay={(event) => {
          audioProps?.onPlay?.(event);
          setPlaying(true);
        }}
        onTimeUpdate={(event) => {
          audioProps?.onTimeUpdate?.(event);
          setCurrentTime(event.currentTarget.currentTime);
        }}
        onEmptied={(event) => {
          audioProps?.onEmptied?.(event);
          syncMedia(event.currentTarget);
        }}
        onVolumeChange={(event) => {
          audioProps?.onVolumeChange?.(event);
          syncMedia(event.currentTarget);
        }}
      />
      <button
        className="cf-audio-player__button"
        type="button"
        aria-label={playing ? copy.pause : copy.play}
        disabled={disabled}
        onClick={() => void togglePlayback()}
      >
        <span className="cf-audio-player__icon cf-audio-player__play-icon" aria-hidden="true" />
      </button>
      <input
        className="cf-audio-player__range cf-audio-player__timeline"
        type="range"
        min={0}
        max={timelineMax}
        step="0.01"
        value={timelineValue}
        aria-label={copy.timeline}
        aria-valuetext={`${formatAudioTime(elapsedTime)} of ${formatAudioTime(resolvedDuration)}`}
        disabled={disabled}
        style={{ "--cf-audio-progress": `${timelineProgress}%` } as AudioRangeStyle}
        onChange={(event) => {
          if (resolvedDuration > 0) seek(event.currentTarget.valueAsNumber);
        }}
      />
      {waveform ? (
        <svg
          className="cf-audio-player__waveform"
          viewBox={waveformViewBox}
          preserveAspectRatio="none"
          aria-hidden="true"
          style={{ "--cf-audio-progress": `${timelineProgress}%` } as AudioRangeStyle}
        >
          <path d={getWaveformPath(waveform)} />
          <path d={getWaveformPath(waveform)} />
        </svg>
      ) : null}
      <span className="cf-audio-player__time">
        {waveform ? (
          // A short recording shows its length until it plays.
          formatAudioTime(!playing && currentTime === 0 ? resolvedDuration : currentTime)
        ) : (
          <>
            {formatAudioTime(elapsedTime)} / {formatAudioTime(resolvedDuration)}
          </>
        )}
      </span>
      {waveform ? null : (
        <div className="cf-audio-player__volume">
          <button
            className="cf-audio-player__button"
            type="button"
            aria-label={muted || volume === 0 ? copy.unmute : copy.mute}
            disabled={disabled}
            onClick={toggleMute}
          >
            <span className="cf-audio-player__icon cf-audio-player__volume-icon" aria-hidden="true" />
          </button>
          <input
            className="cf-audio-player__range"
            type="range"
            min={0}
            max={1}
            step="0.01"
            value={muted ? 0 : volume}
            aria-label={copy.volume}
            aria-valuetext={`${Math.round(volumeProgress)}%`}
            disabled={disabled}
            style={{ "--cf-audio-progress": `${volumeProgress}%` } as AudioRangeStyle}
            onChange={(event) => changeVolume(event.currentTarget.valueAsNumber)}
          />
        </div>
      )}
    </div>
  );
}

export interface VideoPlayerLabels {
  play: string;
  pause: string;
  timeline: string;
  mute: string;
  unmute: string;
  volume: string;
  fullscreen: string;
  exitFullscreen: string;
}

export interface VideoPlayerProps extends HTMLAttributes<HTMLElement>, DensityProps {
  src: string;
  label: string;
  caption?: ReactNode;
  aspectRatio?: CSSProperties["aspectRatio"];
  durationHint?: number;
  disabled?: boolean;
  labels?: Partial<VideoPlayerLabels>;
  videoProps?: Omit<VideoHTMLAttributes<HTMLVideoElement>, "src" | "controls">;
}

type VideoRangeStyle = CSSProperties & { "--cf-video-progress": string };

const subscribeToHydration = () => () => undefined;
const getClientHydrationSnapshot = () => true;
const getServerHydrationSnapshot = () => false;

export function VideoPlayer({
  src,
  label,
  caption,
  aspectRatio = "16 / 9",
  durationHint = 0,
  disabled = false,
  labels,
  videoProps,
  density,
  className,
  style,
  tabIndex = -1,
  onKeyDown,
  children,
  ...props
}: VideoPlayerProps) {
  const copy: VideoPlayerLabels = {
    play: labels?.play ?? "Play video",
    pause: labels?.pause ?? "Pause video",
    timeline: labels?.timeline ?? "Playback position",
    mute: labels?.mute ?? "Mute video",
    unmute: labels?.unmute ?? "Unmute video",
    volume: labels?.volume ?? "Volume",
    fullscreen: labels?.fullscreen ?? "Enter fullscreen",
    exitFullscreen: labels?.exitFullscreen ?? "Exit fullscreen",
  };
  const rootRef = useRef<HTMLElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const startButtonRef = useRef<HTMLButtonElement>(null);
  const playButtonRef = useRef<HTMLButtonElement>(null);
  const fullscreenButtonRef = useRef<HTMLButtonElement>(null);
  const previousVolumeRef = useRef(1);
  const enhanced = useSyncExternalStore(
    subscribeToHydration,
    getClientHydrationSnapshot,
    getServerHydrationSnapshot,
  );
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(durationHint);
  const [muted, setMuted] = useState(Boolean(videoProps?.muted));
  const [playing, setPlaying] = useState(false);
  const [started, setStarted] = useState(false);
  const [volume, setVolume] = useState(1);
  const [fullscreen, setFullscreen] = useState(false);
  const resolvedDuration = finiteAudioDuration(duration) || finiteAudioDuration(durationHint);
  const timelineMax = Math.max(resolvedDuration, 0.01);
  const timelineValue = Math.min(currentTime, timelineMax);
  const timelineProgress = resolvedDuration > 0 ? (timelineValue / resolvedDuration) * 100 : 0;
  // Live streams and unloaded media have no duration, but still report elapsed time.
  const elapsedTime = resolvedDuration > 0 ? timelineValue : currentTime;
  const volumeProgress = muted ? 0 : volume * 100;

  useEffect(() => {
    let wasFullscreen = document.fullscreenElement === rootRef.current;
    const syncFullscreen = () => {
      const isFullscreen = document.fullscreenElement === rootRef.current;
      setFullscreen(isFullscreen);
      if (isFullscreen) rootRef.current?.focus({ preventScroll: true });
      else if (wasFullscreen) fullscreenButtonRef.current?.focus({ preventScroll: true });
      wasFullscreen = isFullscreen;
    };
    document.addEventListener("fullscreenchange", syncFullscreen);
    return () => document.removeEventListener("fullscreenchange", syncFullscreen);
  }, []);

  const syncMedia = (video: HTMLVideoElement) => {
    setCurrentTime(video.currentTime);
    setMuted(video.muted);
    setPlaying(!video.paused);
    setVolume(video.volume);
    setDuration(finiteAudioDuration(video.duration));
    if (!video.paused) setStarted(true);
  };
  // Metadata or autoplay events may have fired before hydration attached the handlers below.
  useEffect(() => {
    if (videoRef.current) syncMedia(videoRef.current);
  }, []);
  const syncDuration = () => {
    const video = videoRef.current;
    if (video) setDuration(finiteAudioDuration(video.duration) || finiteAudioDuration(durationHint));
  };
  const togglePlayback = async () => {
    const video = videoRef.current;
    if (!video || disabled) return;
    if (!video.paused) {
      video.pause();
      return;
    }
    try {
      await video.play();
      setStarted(true);
      if (document.activeElement === startButtonRef.current) {
        playButtonRef.current?.focus({ preventScroll: true });
      }
    } catch {
      setPlaying(false);
    }
  };
  const seek = (nextTime: number) => {
    const video = videoRef.current;
    if (!video) return;
    const normalized = Math.max(0, Math.min(nextTime, resolvedDuration || Number.POSITIVE_INFINITY));
    video.currentTime = normalized;
    setCurrentTime(normalized);
  };
  const changeVolume = (nextVolume: number) => {
    const video = videoRef.current;
    if (!video) return;
    const normalized = Math.max(0, Math.min(nextVolume, 1));
    video.volume = normalized;
    video.muted = normalized === 0;
    if (normalized > 0) previousVolumeRef.current = normalized;
    setVolume(normalized);
    setMuted(normalized === 0);
  };
  const toggleMute = () => {
    const video = videoRef.current;
    if (!video || disabled) return;
    if (video.muted || volume === 0) {
      const restored = video.volume || previousVolumeRef.current || 1;
      video.muted = false;
      video.volume = restored;
      setVolume(restored);
      setMuted(false);
    } else {
      previousVolumeRef.current = volume;
      video.muted = true;
      setMuted(true);
    }
  };
  const toggleFullscreen = async () => {
    const root = rootRef.current;
    if (!root || disabled) return;
    try {
      if (document.fullscreenElement === root) await document.exitFullscreen?.();
      else await root.requestFullscreen?.();
    } catch {
      // Browsers may deny fullscreen; the controls stay usable, so there is nothing to report.
    } finally {
      const isFullscreen = document.fullscreenElement === root;
      setFullscreen(isFullscreen);
      if (isFullscreen) root.focus({ preventScroll: true });
    }
  };
  const handleKeyDown = (event: ReactKeyboardEvent<HTMLElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || disabled) return;
    const target = event.target as Element;
    if (target.closest("input, select, textarea, [contenteditable]:not([contenteditable='false'])")) return;
    if (target.closest("button, a[href]") && (event.key === " " || event.key === "Enter")) return;

    const key = event.key.toLowerCase();
    const video = videoRef.current;
    if (!video) return;
    if (key === " " || key === "k") {
      event.preventDefault();
      void togglePlayback();
    } else if (key === "arrowleft") {
      event.preventDefault();
      seek(video.currentTime - 5);
    } else if (key === "arrowright") {
      event.preventDefault();
      seek(video.currentTime + 5);
    } else if (key === "arrowup") {
      event.preventDefault();
      changeVolume((video.muted ? previousVolumeRef.current : video.volume) + 0.1);
    } else if (key === "arrowdown") {
      event.preventDefault();
      changeVolume((video.muted ? previousVolumeRef.current : video.volume) - 0.1);
    } else if (key === "m") {
      event.preventDefault();
      toggleMute();
    } else if (key === "f") {
      event.preventDefault();
      void toggleFullscreen();
    }
  };

  return (
    <figure
      ref={rootRef}
      className={cx("cf-video-player", className)}
      data-density={density}
      data-enhanced={enhanced}
      data-state={playing ? "playing" : "paused"}
      data-muted={muted || volume === 0}
      data-fullscreen={fullscreen}
      data-started={started}
      data-cf-video-player-managed="true"
      style={{ "--cf-video-aspect-ratio": aspectRatio, ...style } as CSSProperties}
      {...props}
      tabIndex={tabIndex}
      onKeyDown={handleKeyDown}
    >
      <div className="cf-video-player__frame">
        <video
          {...videoProps}
          ref={videoRef}
          className={cx("cf-video-player__media", videoProps?.className)}
          src={src}
          controls={!enhanced}
          playsInline={videoProps?.playsInline ?? true}
          preload={videoProps?.preload ?? "metadata"}
          aria-label={videoProps?.["aria-label"] ?? label}
          onClick={(event) => {
            videoProps?.onClick?.(event);
            if (!event.defaultPrevented) void togglePlayback();
          }}
          onDurationChange={(event) => {
            videoProps?.onDurationChange?.(event);
            if (!event.defaultPrevented) syncDuration();
          }}
          onLoadedMetadata={(event) => {
            videoProps?.onLoadedMetadata?.(event);
            if (!event.defaultPrevented) syncDuration();
          }}
          onEnded={(event) => {
            videoProps?.onEnded?.(event);
            setPlaying(false);
          }}
          onPause={(event) => {
            videoProps?.onPause?.(event);
            setPlaying(false);
          }}
          onPlay={(event) => {
            videoProps?.onPlay?.(event);
            setPlaying(true);
            setStarted(true);
          }}
          onTimeUpdate={(event) => {
            videoProps?.onTimeUpdate?.(event);
            setCurrentTime(event.currentTarget.currentTime);
          }}
          onEmptied={(event) => {
            videoProps?.onEmptied?.(event);
            syncMedia(event.currentTarget);
          }}
          onVolumeChange={(event) => {
            videoProps?.onVolumeChange?.(event);
            syncMedia(event.currentTarget);
          }}
        >
          {children ?? videoProps?.children}
        </video>
        <button
          ref={startButtonRef}
          className="cf-video-player__start"
          type="button"
          aria-label={copy.play}
          disabled={disabled}
          onClick={() => void togglePlayback()}
        >
          <span className="cf-video-player__start-icon" aria-hidden="true" />
        </button>
        <div className="cf-video-player__controls">
          <input
            className="cf-video-player__range cf-video-player__timeline"
            type="range"
            min={0}
            max={timelineMax}
            step="0.01"
            value={timelineValue}
            aria-label={copy.timeline}
            aria-valuetext={`${formatAudioTime(elapsedTime)} of ${formatAudioTime(resolvedDuration)}`}
            disabled={disabled}
            style={{ "--cf-video-progress": `${timelineProgress}%` } as VideoRangeStyle}
            onChange={(event) => {
              if (resolvedDuration > 0) seek(event.currentTarget.valueAsNumber);
            }}
          />
          <button
            ref={playButtonRef}
            className="cf-video-player__button"
            type="button"
            aria-label={playing ? copy.pause : copy.play}
            disabled={disabled}
            onClick={() => void togglePlayback()}
          >
            <span className="cf-video-player__icon cf-video-player__play-icon" aria-hidden="true" />
          </button>
          <span className="cf-video-player__time">
            {formatAudioTime(elapsedTime)} / {formatAudioTime(resolvedDuration)}
          </span>
          <div className="cf-video-player__volume">
            <button
              className="cf-video-player__button"
              type="button"
              aria-label={muted || volume === 0 ? copy.unmute : copy.mute}
              disabled={disabled}
              onClick={toggleMute}
            >
              <span className="cf-video-player__icon cf-video-player__volume-icon" aria-hidden="true" />
            </button>
            <input
              className="cf-video-player__range"
              type="range"
              min={0}
              max={1}
              step="0.01"
              value={muted ? 0 : volume}
              aria-label={copy.volume}
              aria-valuetext={`${Math.round(volumeProgress)}%`}
              disabled={disabled}
              style={{ "--cf-video-progress": `${volumeProgress}%` } as VideoRangeStyle}
              onChange={(event) => changeVolume(event.currentTarget.valueAsNumber)}
            />
          </div>
          <button
            ref={fullscreenButtonRef}
            className="cf-video-player__button cf-video-player__fullscreen"
            type="button"
            aria-label={fullscreen ? copy.exitFullscreen : copy.fullscreen}
            disabled={disabled}
            onClick={() => void toggleFullscreen()}
          >
            <span className="cf-video-player__icon cf-video-player__fullscreen-icon" aria-hidden="true" />
          </button>
        </div>
      </div>
      {caption ? <figcaption className="cf-video-player__caption">{caption}</figcaption> : null}
    </figure>
  );
}

export interface PopoverProps extends HTMLAttributes<HTMLDivElement>, DensityProps {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  trigger: ReactNode;
  triggerLabel?: string;
  placement?: "top" | "right" | "bottom" | "left";
}

export const Popover = forwardRef<HTMLDivElement, PopoverProps>(function Popover(
  {
    open: controlledOpen,
    defaultOpen = false,
    onOpenChange,
    trigger,
    triggerLabel,
    placement = "bottom",
    id: providedId,
    hidden: hiddenProp,
    popover: popoverMode = "manual",
    density,
    className,
    children,
    ...props
  },
  forwardedRef,
) {
  const [open, setOpen] = useControllableState({
    value: controlledOpen,
    defaultValue: defaultOpen,
    onChange: onOpenChange,
  });
  const [ref, setRef] = usePopoverElement(open, setOpen, forwardedRef);
  const rootRef = useRef<HTMLDivElement>(null);
  const generatedId = useId();
  const id = providedId ?? generatedId;
  useFloatingPositioning(open, ref, rootRef, ".cf-popover__trigger", placement);
  return (
    <div ref={rootRef} className="cf-popover-root" data-density={density}>
      <Trigger
        trigger={trigger}
        className="cf-popover__trigger"
        label={triggerLabel}
        defaultLabel="Toggle popover"
        controls={id}
        expanded={open}
        onPress={() => setOpen((value) => !value)}
      />
      <div
        {...props}
        ref={setRef}
        id={id}
        className={cx("cf-popover", className)}
        data-state={open ? "open" : "closed"}
        data-cf-fallback-open={open ? "true" : undefined}
        data-cf-positioned="anchor"
        data-placement={placement}
        hidden={hiddenProp ?? !open}
        popover={popoverMode}
      >
        {children}
      </div>
    </div>
  );
});

export interface ReactTabItem extends TabItem {
  content: ReactNode;
}

export interface TabsProps extends Omit<HTMLAttributes<HTMLDivElement>, "children">, DensityProps {
  items: readonly ReactTabItem[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  label?: string;
  orientation?: "horizontal" | "vertical";
  activation?: "automatic" | "manual";
  /** Scrolls the content when the parent has a fixed height. */
  scrollable?: boolean;
  /** Fills the height of the parent. The content scrolls, or a Panel fills it. */
  fullHeight?: boolean;
  /** Tabs with the same key have the same selection, also on the next page. */
  syncKey?: string;
}

export const Tabs = forwardRef<HTMLDivElement, TabsProps>(function Tabs(
  {
    items,
    value: controlledValue,
    defaultValue,
    onValueChange,
    label = "Tabs",
    orientation = "horizontal",
    activation = "automatic",
    scrollable = false,
    fullHeight = false,
    syncKey,
    density,
    className,
    ...props
  },
  forwardedRef,
) {
  const [rootRef, setRoot] = useMergedRef(forwardedRef);
  const first = items.find((item) => !item.disabled)?.id ?? "";
  const [value, setValue] = useControllableState({
    value: controlledValue,
    defaultValue: defaultValue ?? first,
    onChange: onValueChange,
  });
  // A disabled, unknown, or removed value must not leave the tab list without a tab stop.
  const selected = items.some((item) => item.id === value && !item.disabled) ? value : first;
  const syncRef = useRef<TabsSync | null>(null);
  const applyRef = useRef<(value: string) => void>(undefined);
  useEffect(() => {
    applyRef.current = (next) => {
      if (next !== selected && items.some((item) => item.id === next && !item.disabled)) setValue(next);
    };
  });
  useEffect(() => {
    if (!syncKey) return;
    const sync = createTabsSync(syncKey, (next) => applyRef.current?.(next));
    syncRef.current = sync;
    const saved = sync.get();
    if (saved) applyRef.current?.(saved);
    return () => {
      syncRef.current = null;
      sync.destroy();
    };
  }, [syncKey]);
  const select = (next: string) => {
    setValue(next);
    if (next !== selected) syncRef.current?.set(next, rootRef.current ?? undefined);
  };
  const id = useId();
  const tabId = (item: ReactTabItem) => `${id}-tab-${encodeURIComponent(item.id)}`;
  const panelId = (item: ReactTabItem) => `${id}-panel-${encodeURIComponent(item.id)}`;
  const refs = useRef<Array<HTMLButtonElement | null>>([]);
  const moveFocus = (index: number, direction: 1 | -1) => {
    let next = index;
    for (let count = 0; count < items.length; count += 1) {
      next = (next + direction + items.length) % items.length;
      const item = items[next];
      if (item && !item.disabled) {
        const tab = refs.current[next];
        tab?.focus();
        if (tab) revealTab(tab);
        if (activation === "automatic") select(item.id);
        break;
      }
    }
  };
  return (
    <div
      ref={setRoot}
      className={cx("cf-tabs", className)}
      data-density={density}
      data-orientation={orientation}
      data-scrollable={scrollable || undefined}
      data-full-height={fullHeight || undefined}
      {...props}
    >
      <div className="cf-tabs__list" role="tablist" aria-label={label} aria-orientation={orientation}>
        {items.map((item, index) => (
          <button
            key={item.id}
            ref={(node) => {
              refs.current[index] = node;
            }}
            id={tabId(item)}
            className="cf-tabs__tab"
            type="button"
            role="tab"
            disabled={item.disabled}
            tabIndex={selected === item.id ? 0 : -1}
            aria-selected={selected === item.id}
            aria-controls={panelId(item)}
            data-state={selected === item.id ? "active" : "inactive"}
            onClick={() => select(item.id)}
            onKeyDown={(event) => {
              const [previous, next] =
                orientation === "vertical"
                  ? ["ArrowUp", "ArrowDown"]
                  : getComputedStyle(event.currentTarget).direction === "rtl"
                    ? ["ArrowRight", "ArrowLeft"]
                    : ["ArrowLeft", "ArrowRight"];
              if (event.key === previous) {
                event.preventDefault();
                moveFocus(index, -1);
              }
              if (event.key === next) {
                event.preventDefault();
                moveFocus(index, 1);
              }
              if (event.key === "Home") {
                event.preventDefault();
                moveFocus(-1, 1);
              }
              if (event.key === "End") {
                event.preventDefault();
                moveFocus(0, -1);
              }
              if (activation === "manual" && (event.key === "Enter" || event.key === " ")) {
                event.preventDefault();
                select(item.id);
              }
            }}
          >
            {item.label}
          </button>
        ))}
      </div>
      {items.map((item) => (
        <div
          key={item.id}
          id={panelId(item)}
          className="cf-tabs__panel"
          role="tabpanel"
          aria-labelledby={tabId(item)}
          tabIndex={0}
          hidden={selected !== item.id}
        >
          {item.content}
        </div>
      ))}
    </div>
  );
});

export interface ReactAccordionItem extends AccordionItem {
  content: ReactNode;
}

export interface AccordionProps extends Omit<HTMLAttributes<HTMLDivElement>, "children">, DensityProps {
  items: readonly ReactAccordionItem[];
  value?: readonly string[];
  defaultValue?: readonly string[];
  onValueChange?: (value: readonly string[]) => void;
  multiple?: boolean;
}

export function Accordion({
  items,
  value: controlledValue,
  defaultValue = [],
  onValueChange,
  multiple = false,
  density,
  className,
  ...props
}: AccordionProps) {
  const [value, setValue] = useControllableState<readonly string[]>({
    value: controlledValue,
    defaultValue,
    onChange: onValueChange,
  });
  const baseId = useId();
  const summaryRefs = useRef<Array<HTMLElement | null>>([]);
  const toggle = (id: string, open: boolean) =>
    setValue((current) =>
      open ? (multiple ? [...new Set([...current, id])] : [id]) : current.filter((entry) => entry !== id),
    );
  const focusSummary = (from: number, direction: 1 | -1) => {
    let index = from;
    for (let count = 0; count < items.length; count += 1) {
      index = (index + direction + items.length) % items.length;
      if (!items[index]?.disabled) {
        summaryRefs.current[index]?.focus();
        return;
      }
    }
  };
  return (
    <div
      className={cx("cf-accordion", className)}
      data-density={density}
      data-multiple={multiple || undefined}
      {...props}
    >
      {items.map((item, index) => (
        <details
          className="cf-accordion__item"
          key={item.id}
          open={value.includes(item.id)}
          data-state={value.includes(item.id) ? "open" : "closed"}
          data-disabled={item.disabled || undefined}
        >
          <summary
            ref={(node) => {
              summaryRefs.current[index] = node;
            }}
            className="cf-accordion__trigger"
            id={`${baseId}-trigger-${encodeURIComponent(item.id)}`}
            aria-controls={`${baseId}-panel-${encodeURIComponent(item.id)}`}
            aria-expanded={value.includes(item.id)}
            aria-disabled={item.disabled || undefined}
            tabIndex={item.disabled ? -1 : 0}
            onClick={(event) => {
              event.preventDefault();
              if (!item.disabled) toggle(item.id, !value.includes(item.id));
            }}
            onKeyDown={(event) => {
              if (event.key === "ArrowDown") {
                event.preventDefault();
                focusSummary(index, 1);
              } else if (event.key === "ArrowUp") {
                event.preventDefault();
                focusSummary(index, -1);
              } else if (event.key === "Home") {
                event.preventDefault();
                focusSummary(-1, 1);
              } else if (event.key === "End") {
                event.preventDefault();
                focusSummary(0, -1);
              }
            }}
          >
            {item.heading}
            <span className="cf-accordion__icon" aria-hidden="true" />
          </summary>
          <div
            className="cf-accordion__content"
            id={`${baseId}-panel-${encodeURIComponent(item.id)}`}
            role="region"
            aria-labelledby={`${baseId}-trigger-${encodeURIComponent(item.id)}`}
          >
            {item.content}
          </div>
        </details>
      ))}
    </div>
  );
}

export interface TooltipProps
  extends Omit<HTMLAttributes<HTMLSpanElement>, "content" | "children">, DensityProps {
  content: ReactNode;
  children: ReactElement;
  delay?: number;
  placement?: "top" | "right" | "bottom" | "left";
}

export function Tooltip({
  content,
  children,
  delay = 1000,
  placement = "top",
  density,
  className,
  ...props
}: TooltipProps) {
  const rootRef = useRef<HTMLSpanElement>(null);
  const surfaceRef = useRef<HTMLSpanElement>(null);
  const id = useId();
  useEffect(() => {
    const surface = surfaceRef.current;
    const wrapper = rootRef.current?.querySelector<HTMLElement>(".cf-tooltip__trigger") ?? null;
    if (!surface || !wrapper) return;
    let trigger: HTMLElement | null = null;
    let controller: ReturnType<typeof createTooltipController> | null = null;
    const connect = () => {
      const next =
        wrapper.querySelector<HTMLElement>(
          'a[href], button, input, select, textarea, [contenteditable="true"], [tabindex]:not([tabindex="-1"])',
        ) ?? wrapper;
      if (next === trigger) return;
      controller?.destroy();
      trigger = next;
      controller = createTooltipController(surface, { triggers: trigger, delay, placement });
    };
    connect();
    // The child may swap its interactive element, for example when it leaves a loading state.
    const observer = new MutationObserver(connect);
    observer.observe(wrapper, { childList: true, subtree: true });
    return () => {
      observer.disconnect();
      controller?.destroy();
    };
  }, [delay, placement]);

  const trigger = Children.only(children);
  return (
    <span ref={rootRef} className="cf-tooltip-root" data-density={density}>
      <span className="cf-tooltip__trigger">{trigger}</span>
      <span
        ref={surfaceRef}
        id={id}
        role="tooltip"
        className={cx("cf-tooltip", className)}
        data-state="closed"
        data-placement={placement}
        popover="manual"
        {...props}
      >
        {content}
      </span>
    </span>
  );
}

type AnimatedToastRecord = ToastRecord & { state: "open" | "closed" };

interface ToastContextValue {
  toasts: readonly AnimatedToastRecord[];
  toast: ToastFunction;
  dismiss: (id: string) => void;
  finishDismissal: (id: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);
const TOAST_EVENT = "cf:toast";
const TOAST_UPDATE_EVENT = "cf:toast-update";
let toastSequence = 0;
const TOAST_EXIT_FALLBACK_MS = 250;
/** How long an expired toast stays after the user stops reading or using it. */
const TOAST_HOLD_MS = 1000;

function createToastId(): string {
  toastSequence += 1;
  return `cf-toast-${toastSequence}`;
}

interface ToastUpdateDetail {
  id: string;
  changes: ToastChanges;
  /** Set by the providers that show the toast. */
  found: boolean;
}

function dispatchToast(input: ToastInput): string {
  const id = input.id ?? createToastId();
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent<ToastInput>(TOAST_EVENT, { detail: { ...input, id } }));
  }
  return id;
}

function dispatchToastUpdate(id: string, changes: ToastChanges): boolean {
  if (typeof window === "undefined") return false;
  const detail: ToastUpdateDetail = { id, changes, found: false };
  window.dispatchEvent(new CustomEvent(TOAST_UPDATE_EVENT, { detail }));
  return detail.found;
}

/** Dispatch a toast to mounted providers and return its stable dismissal ID. */
export const toast: ToastFunction = /* @__PURE__ */ createToastFunction<ToastInput>(
  dispatchToast,
  dispatchToastUpdate,
);

export interface ToastProviderProps {
  children: ReactNode;
  limit?: number;
  defaultDuration?: number;
}

export function ToastProvider({ children, limit = 5, defaultDuration = 5000 }: ToastProviderProps) {
  const [toasts, setToasts] = useState<AnimatedToastRecord[]>([]);
  const toastsRef = useRef<AnimatedToastRecord[]>([]);
  const timers = useRef(new Map<string, number>());

  const clearTimer = useCallback((id: string) => {
    const timer = timers.current.get(id);
    if (timer) clearTimeout(timer);
    timers.current.delete(id);
  }, []);

  const finishDismissal = useCallback(
    (id: string) => {
      clearTimer(id);
      const next = toastsRef.current.filter((item) => item.id !== id);
      toastsRef.current = next;
      setToasts(next);
    },
    [clearTimer],
  );

  const dismiss = useCallback(
    (id: string) => {
      clearTimer(id);
      const current = toastsRef.current.find((item) => item.id === id);
      if (!current || current.state === "closed") return;
      const shouldAnimate =
        typeof window.AnimationEvent === "function" &&
        typeof window.matchMedia === "function" &&
        !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (!shouldAnimate) {
        finishDismissal(id);
        return;
      }
      const next = toastsRef.current.map((item) =>
        item.id === id ? { ...item, state: "closed" as const } : item,
      );
      toastsRef.current = next;
      setToasts(next);
      timers.current.set(
        id,
        window.setTimeout(() => finishDismissal(id), TOAST_EXIT_FALLBACK_MS),
      );
    },
    [clearTimer, finishDismissal],
  );

  const createRecord = useCallback(
    (id: string, input: ToastInput): AnimatedToastRecord => ({
      id,
      title: input.title,
      tone: input.tone ?? "neutral",
      duration: input.duration ?? defaultDuration,
      state: "open",
      ...(input.description === undefined ? {} : { description: input.description }),
      ...(input.action === undefined ? {} : { action: input.action }),
      ...(input.pending ? { pending: true } : {}),
    }),
    [defaultDuration],
  );

  const startTimer = useCallback(
    ({ id, duration, pending }: AnimatedToastRecord) => {
      clearTimer(id);
      if (pending || duration <= 0 || !Number.isFinite(duration)) return;
      const expire = () => {
        if (isToastHeld(id)) timers.current.set(id, window.setTimeout(expire, TOAST_HOLD_MS));
        else dismiss(id);
      };
      timers.current.set(id, window.setTimeout(expire, duration));
    },
    [clearTimer, dismiss],
  );

  const add = useCallback(
    (input: ToastInput) => {
      const id = input.id ?? createToastId();
      const record = createRecord(id, input);
      clearTimer(id);
      const previous = toastsRef.current;
      const boundedLimit = Math.max(0, limit);
      const candidates = [...previous.filter((item) => item.id !== id), record];
      const next = boundedLimit === 0 ? [] : candidates.slice(-boundedLimit);
      const retained = new Set(next.map((item) => item.id));
      for (const item of previous) if (!retained.has(item.id)) clearTimer(item.id);
      toastsRef.current = next;
      setToasts(next);
      if (retained.has(id)) startTimer(record);
      return id;
    },
    [clearTimer, createRecord, limit, startTimer],
  );

  const update = useCallback(
    (id: string, changes: ToastChanges) => {
      const current = toastsRef.current.find((item) => item.id === id && item.state === "open");
      if (!current) return false;
      const record = createRecord(id, { ...current, ...changes } as ToastInput);
      const next = toastsRef.current.map((item) => (item === current ? record : item));
      toastsRef.current = next;
      setToasts(next);
      startTimer(record);
      return true;
    },
    [createRecord, startTimer],
  );

  useEffect(() => {
    const listener = (event: Event) => add((event as CustomEvent<ToastInput>).detail);
    const updateListener = (event: Event) => {
      const { detail } = event as CustomEvent<ToastUpdateDetail>;
      if (update(detail.id, detail.changes)) detail.found = true;
    };
    window.addEventListener(TOAST_EVENT, listener);
    window.addEventListener(TOAST_UPDATE_EVENT, updateListener);
    return () => {
      window.removeEventListener(TOAST_EVENT, listener);
      window.removeEventListener(TOAST_UPDATE_EVENT, updateListener);
    };
  }, [add, update]);

  useEffect(
    () => () => {
      for (const timer of timers.current.values()) clearTimeout(timer);
      timers.current.clear();
      toastsRef.current = [];
    },
    [],
  );

  // The functions read refs only when an event handler or an effect calls them.
  // eslint-disable-next-line react-hooks/refs
  const scopedToast = useMemo(() => createToastFunction<ToastInput>(add, update), [add, update]);
  const context = useMemo(
    () => ({ toasts, toast: scopedToast, dismiss, finishDismissal }),
    [toasts, scopedToast, dismiss, finishDismissal],
  );
  return <ToastContext.Provider value={context}>{children}</ToastContext.Provider>;
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) throw new Error("useToast must be used inside ToastProvider");
  return { toast: context.toast, dismiss: context.dismiss };
}

export interface ToastViewportProps extends HTMLAttributes<HTMLDivElement>, DensityProps {
  label?: string;
  closeLabel?: string;
  position?: "top-left" | "top-right" | "bottom-left" | "bottom-right";
}

export function ToastViewport({
  label = "Notifications",
  closeLabel = "Dismiss notification",
  position = "bottom-right",
  density,
  className,
  ...props
}: ToastViewportProps) {
  const context = useContext(ToastContext);
  if (!context) throw new Error("ToastViewport must be used inside ToastProvider");
  const { toasts } = context;
  const [root, setRoot] = useState<HTMLElement | null>(null);
  const layerRef = useRef<ToastLayer | null>(null);
  // The list moves into an open modal dialog. A portal keeps its events working in any container.
  const host = useMemo(() => {
    const element = root?.ownerDocument.createElement("div") ?? null;
    if (element) element.className = "cf-toast-root";
    return element;
  }, [root]);

  useEffect(() => {
    const viewport = host?.firstElementChild;
    if (!root || !host || !viewport) return;
    root.append(host);
    const layer = createToastLayer(viewport as HTMLElement, host);
    layerRef.current = layer;
    return () => {
      layerRef.current = null;
      layer.destroy();
      host.remove();
    };
  }, [root, host]);
  useEffect(() => layerRef.current?.update(), [host, toasts]);

  const list = (
    <div
      className={cx("cf-toast-viewport", className)}
      data-density={density}
      data-position={position}
      role="region"
      aria-label={label}
      aria-live="polite"
      {...props}
    >
      {toasts.map((item) => (
        <div
          className="cf-toast"
          data-cf-toast-id={item.id}
          data-state={item.state}
          data-tone={item.tone}
          key={item.id}
          role={item.tone === "danger" ? "alert" : "status"}
          onAnimationEnd={(event) => {
            if (event.target === event.currentTarget && item.state === "closed") {
              context.finishDismissal(item.id);
            }
          }}
        >
          <div className="cf-toast__content">
            <strong className="cf-toast__title">
              {item.pending ? <span className="cf-spinner" data-size="sm" aria-hidden="true" /> : null}
              {item.title}
            </strong>
            {item.description ? <div className="cf-toast__description">{item.description}</div> : null}
          </div>
          {item.action ? (
            <button
              type="button"
              className="cf-toast__action"
              onClick={() => {
                item.action?.onClick();
                context.dismiss(item.id);
              }}
            >
              {item.action.label}
            </button>
          ) : null}
          <button
            type="button"
            className="cf-toast__close"
            aria-label={closeLabel}
            onClick={() => context.dismiss(item.id)}
          >
            ×
          </button>
        </div>
      ))}
    </div>
  );
  return (
    <div className="cf-toast-root" ref={setRoot}>
      {host ? createPortal(list, host) : list}
    </div>
  );
}

export { Reactions } from "./reactions.js";
export type { ReactionsProps } from "./reactions.js";
export { Poll } from "./poll.js";
export type { PollProps } from "./poll.js";
export { EmojiPicker } from "./emoji-picker.js";
export type { EmojiPickerProps } from "./emoji-picker.js";
export { VoiceRecorder } from "./voice-recorder.js";
export type { VoiceRecorderProps } from "./voice-recorder.js";
export { LineChart } from "./line-chart.js";
export type { LineChartProps } from "./line-chart.js";
export { FieldList } from "./field-list.js";
export type { FieldListProps } from "./field-list.js";
export { Board } from "./board.js";
export type { BoardProps } from "./board.js";
export { Calendar } from "./calendar.js";
export type { CalendarProps } from "./calendar.js";
export { Log } from "./log.js";
export type { LogProps } from "./log.js";
export { useShortcuts } from "./use-shortcuts.js";
export { ColorField } from "./color-field.js";
export type { ColorFieldProps } from "./color-field.js";
export { Tree } from "./tree.js";
export type { TreeProps } from "./tree.js";
export { Listbox } from "./listbox.js";
export type { ListboxProps } from "./listbox.js";
export { Panel } from "./panel.js";
export type { PanelProps } from "./panel.js";
export { Splitter } from "./splitter.js";
export { StatusBar } from "./status-bar.js";
export type { StatusBarProps } from "./status-bar.js";
export type { SplitterPane, SplitterProps } from "./splitter.js";
export { DropdownMenu } from "./menu.js";
export type { DropdownMenuProps } from "./menu.js";
export { ContextMenu } from "./context-menu.js";
export { getContextMenuPosition } from "@cofob/design-system-css";
export type { ContextMenuProps } from "./context-menu.js";
export { MenuBar } from "./menu-bar.js";
export type { MenuBarProps } from "./menu-bar.js";
