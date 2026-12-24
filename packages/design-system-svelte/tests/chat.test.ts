import { createRawSnippet } from "svelte";
import { render } from "svelte/server";
import { expect, it } from "vitest";
import ChatThread from "../src/lib/components/ChatThread.svelte";
import MessageComposer from "../src/lib/components/MessageComposer.svelte";

it("renders dates in the given locale and time zone on the server", () => {
  const { body } = render(ChatThread, {
    props: {
      messages: [{ id: "1", author: "Jonas", text: "Hi", dateTime: "2026-07-20T07:12:00Z", status: "sent" }],
      locale: "en-GB",
      timeZone: "Europe/Berlin",
      scrollable: true,
    },
  });
  expect(body).toContain('<time datetime="2026-07-20">20 July 2026</time>');
  expect(body).toContain('datetime="2026-07-20T07:12:00Z">09:12</time>');
  expect(body).toMatch(/<ol[^>]*tabindex="0"/u);
  expect(body).toMatch(/<button[^>]*data-cf-chat-new[^>]*hidden/u);
});

it("adds nothing without the new parameters", () => {
  const { body } = render(ChatThread, { props: { messages: [{ id: "1", author: "Mira", text: "Hi" }] } });
  expect(body).toContain('<ol class="cf-chat-thread" aria-label="Conversation">');
  expect(body.match(/<li/gu)).toHaveLength(1);
});

it("renders a form that works without JavaScript", () => {
  const { body } = render(MessageComposer, {
    props: { name: "question", action: "/questions/", method: "post", defaultValue: "Hi" },
  });
  expect(body).toMatch(/<form[^>]*action="\/questions\/"[^>]*>/u);
  expect(body).toMatch(/<textarea[^>]*required[^>]*name="question"[^>]*>Hi<\/textarea>/u);
  expect(body).toMatch(/<button type="submit"(?![^>]* disabled)[^>]*>/u);
});

it("shows actions next to each message and fills its container", () => {
  const { body } = render(ChatThread, {
    props: {
      messages: [{ id: "1", author: "Mira", text: "Hi" }],
      actions: createRawSnippet((message: () => { id: string }) => ({
        render: () => `<button>Answer ${message().id}</button>`,
      })),
      fullHeight: true,
    },
  });
  expect(body).toMatch(/<div class="cf-chat__actions">.*<button>Answer 1<\/button>/u);
  expect(body).toMatch(/<ol[^>]*data-scrollable="true" data-full-height="true" tabindex="0"/u);
});
