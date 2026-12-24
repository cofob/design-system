<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";
  import {
    createChatThreadController,
    defaultChatThreadLabels,
    getChatRows,
    type ChatThreadLabels,
  } from "@cofob/design-system-css";
  import { avatarInitials, cx } from "../internal.js";
  import type { ChatMessage, DensityProps } from "../types.js";

  interface Props extends Omit<HTMLAttributes<HTMLOListElement>, "children">, DensityProps {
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
    actions?: Snippet<[ChatMessage]>;
    labels?: Partial<ChatThreadLabels>;
  }

  let {
    messages,
    authors = "all",
    unreadFrom,
    selected = $bindable(),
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
    class: className,
    ...rest
  }: Props = $props();

  const scrolls = $derived(scrollable || fullHeight);
  const texts = $derived({ ...defaultChatThreadLabels, ...labels });
  const rows = $derived(getChatRows(messages, { locale, timeZone, dateLabels }));

  function isSnippet(value: ChatMessage["body"]): value is Exclude<ChatMessage["body"], string | undefined> {
    return typeof value === "function";
  }

  function manageScroll(item: HTMLLIElement) {
    return createChatThreadController(item.parentElement as HTMLElement, {
      onLoadOlder: () => onLoadOlder?.(),
      onLoadNewer: () => onLoadNewer?.(),
      onJumpToEnd: () => onJumpToEnd?.(),
    });
  }

  function select(id: string, checked: boolean) {
    const others = (selected ?? []).filter((entry) => entry !== id);
    selected = checked ? [...others, id] : others;
    onSelectedChange?.([...selected]);
  }
</script>

{#snippet body(
  message: ChatMessage,
)}{#if typeof message.body === "string"}{message.body}{:else if isSnippet(message.body)}{@render message.body(
      message,
    )}{:else}{message.text}{/if}{/snippet}

<!-- A scroll area needs a tab stop, so that the keyboard can scroll it. -->
<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
<ol
  class={cx("cf-chat-thread", className)}
  data-density={density}
  aria-label={label}
  data-focusable-messages={focusableMessages || undefined}
  data-has-older={onLoadOlder ? true : undefined}
  data-has-newer={onLoadNewer ? true : undefined}
  data-scrollable={scrolls || undefined}
  data-full-height={fullHeight || undefined}
  tabindex={scrolls ? 0 : undefined}
  {...rest}
>
  {#each messages as message, index (message.id)}
    {@const { groupStart, groupEnd, date, time } = rows[index]!}
    {@const showAuthor = authors === "all" || (authors === "others" && !message.own)}
    {#snippet timestamp()}
      {#if time}<time class="cf-chat__timestamp" datetime={message.dateTime ?? time}>{time}</time>{/if}
    {/snippet}
    {#if date}
      <li class="cf-chat__date"><time datetime={date.day}>{date.label}</time></li>
    {/if}
    {#if message.id === unreadFrom}<li class="cf-chat__unread">{texts.newMessages}</li>{/if}
    {#if message.variant === "event"}
      <li class="cf-chat__event" data-message-id={message.id}>{@render body(message)}</li>
    {:else}
      <!-- The row takes the focus when its retry button disappears. -->
      <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
      <li
        class="cf-chat__row"
        data-message-id={message.id}
        data-variant={message.variant === "plain" ? "plain" : undefined}
        data-own={message.own || undefined}
        data-group-start={groupStart || undefined}
        data-group-end={groupEnd || undefined}
        tabindex={focusableMessages || (message.status && onRetry) ? -1 : undefined}
      >
        {#if selected}
          <label class="cf-chat__select">
            <input
              type="checkbox"
              class="cf-checkbox"
              aria-label={[`${texts.select}: ${message.author}`, time].filter(Boolean).join(", ")}
              checked={selected.includes(message.id)}
              onchange={(event) => select(message.id, event.currentTarget.checked)}
            />
          </label>
        {/if}
        {#if !showAuthor}{:else if message.avatar}
          <img
            class="cf-chat__avatar"
            src={message.avatar.src}
            alt=""
            width={message.avatar.width}
            height={message.avatar.height}
            srcset={message.avatar.srcSet ?? message.avatar.srcset}
            sizes={message.avatar.sizes}
            loading="lazy"
            decoding="async"
          />
        {:else}
          <span class="cf-chat__avatar" aria-hidden="true">{avatarInitials(message.author)}</span>
        {/if}
        <div class="cf-chat__message">
          <div class="cf-chat__bubble">
            {#if groupStart && showAuthor}
              <p class="cf-chat__author"><strong>{message.author}</strong></p>
            {:else}<span class="cf-visually-hidden">{message.author}: </span>{/if}
            {#if message.body !== undefined || message.text}
              <!-- Content can have paragraphs and components, which HTML does not allow in a span. -->
              <svelte:element
                this={isSnippet(message.body) && !message.link ? "div" : "span"}
                class="cf-chat__text">{@render body(message)}</svelte:element
              >
            {/if}
            {#if message.link}
              {#if message.body !== undefined || message.text}<br />{/if}<a
                class="cf-link"
                href={message.link}
                target={message.linkExternal ? "_blank" : undefined}
                rel={message.linkExternal ? "noopener noreferrer" : undefined}
                >{message.linkLabel ?? message.link}</a
              >
            {/if}
            {#if message.status || message.edited}
              <div class="cf-chat__meta">
                {#if message.edited}<span class="cf-chat__edited">{texts.edited}</span>{/if}
                {@render timestamp()}
                {#if message.status}
                  <span
                    class="cf-chat__status"
                    data-status={message.status}
                    aria-live={message.status === "sent" || message.status === "read" ? "off" : "polite"}
                    >{texts[message.status]}</span
                  >
                {/if}
                {#if message.status === "failed" && onRetry}
                  <button
                    type="button"
                    class="cf-chat__retry"
                    onclick={(event) => {
                      event.currentTarget.closest("li")?.focus({ preventScroll: true });
                      onRetry(message);
                    }}>{texts.retry}</button
                  >
                {/if}
              </div>
            {:else}
              {@render timestamp()}
            {/if}
          </div>
          {#if actions}<div class="cf-chat__actions">{@render actions(message)}</div>{/if}
        </div>
      </li>
    {/if}
  {/each}
  {#if typing}
    <li class="cf-chat__typing" aria-live="polite" aria-atomic="true">
      {#if typing.length > 0}<span class="cf-chat__typing-dots" aria-hidden="true"><span></span></span><span
          >{texts.typing(typing)}</span
        >{/if}
    </li>
  {/if}
  {#if scrolls}
    <!-- The controller owns the live region, the number, and the hidden state of the button. -->
    <li class="cf-chat__new" use:manageScroll>
      <span class="cf-visually-hidden" aria-live="polite" data-cf-chat-status></span>
      <button type="button" class="cf-button" data-variant="secondary" data-size="sm" data-cf-chat-new hidden
        >{texts.newMessages} <span class="cf-badge" data-tone="accent" data-cf-chat-new-count></span></button
      >
      {#if onJumpToEnd}
        <button
          type="button"
          class="cf-icon-button"
          aria-label={texts.latest}
          title={texts.latest}
          data-cf-chat-end
          hidden
        >
          <span class="cf-chat__end-icon" aria-hidden="true"></span>
        </button>
      {/if}
    </li>
  {/if}
</ol>
