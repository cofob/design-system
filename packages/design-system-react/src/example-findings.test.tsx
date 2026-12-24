import { fireEvent, render, screen } from "@testing-library/react";
import { createRef } from "react";
import { expect, it, vi } from "vitest";
import {
  Button,
  ChatThread,
  Checkbox,
  Form,
  Heading,
  IconButton,
  MessageComposer,
  Meter,
  Section,
  Select,
  Slider,
  Stack,
  Switch,
  Table,
  Tabs,
} from "./index.js";
import { CodeBlock } from "./static.js";

it("renders Button and IconButton as links", () => {
  const onClick = vi.fn((event: React.MouseEvent) => event.preventDefault());
  const ref = createRef<HTMLAnchorElement>();
  const { rerender } = render(
    <Button ref={ref} href="/a/" onClick={onClick}>
      Go
    </Button>,
  );
  const link = screen.getByRole("link", { name: "Go" });
  expect(ref.current).toBe(link);
  expect(link).toHaveAttribute("href", "/a/");
  expect(link).not.toHaveAttribute("type");
  fireEvent.click(link);
  expect(onClick).toHaveBeenCalledTimes(1);

  rerender(
    <Button href="/a/" disabled onClick={onClick}>
      Go
    </Button>,
  );
  const disabled = screen.getByRole("link", { name: "Go" });
  expect(disabled).toHaveAttribute("aria-disabled", "true");
  expect(disabled).not.toHaveAttribute("href");
  expect(disabled).not.toHaveAttribute("disabled");
  fireEvent.click(disabled);
  expect(onClick).toHaveBeenCalledTimes(1);

  rerender(<IconButton href="/b/" label="Settings" loading />);
  const loading = screen.getByRole("link", { name: "Settings" });
  expect(loading).toHaveAttribute("aria-busy", "true");
  expect(loading).toHaveAttribute("tabindex", "0");
  expect(loading).not.toHaveAttribute("href");
});

it("connects the error of Checkbox and Switch without a change of the name", () => {
  render(
    <Form errors={{ news: "From the form" }}>
      <Checkbox name="terms" label="Terms" error="Accept the terms." />
      <Switch name="news" label="News" error="Own error" />
    </Form>,
  );
  const checkbox = screen.getByRole("checkbox", { name: "Terms" });
  expect(checkbox).toBeInvalid();
  expect(checkbox).toHaveAccessibleDescription("Accept the terms.");
  expect(screen.getByRole("switch", { name: "News" })).toHaveAccessibleDescription("Own error");
  expect(screen.getAllByRole("alert")).toHaveLength(2);
});

it("names the table and keeps its scroll container out of the landmarks", () => {
  render(
    <Table label="Ports" verticalAlign="middle">
      <tbody />
    </Table>,
  );
  expect(screen.getByRole("table", { name: "Ports" })).toHaveAttribute("data-vertical-align", "middle");
  expect(screen.getByRole("group", { name: "Ports" })).toHaveAttribute("tabindex", "0");
  expect(screen.queryByRole("region")).toBeNull();
});

it("sends an empty message only with allowEmpty and gives the textarea", async () => {
  const onSend = vi.fn();
  const inputRef = createRef<HTMLTextAreaElement>();
  const { rerender } = render(<MessageComposer label="Message" onSend={onSend} inputRef={inputRef} />);
  expect(inputRef.current).toBe(screen.getByRole("textbox"));
  fireEvent.keyDown(inputRef.current!, { key: "Enter" });
  expect(onSend).not.toHaveBeenCalled();
  rerender(<MessageComposer label="Message" onSend={onSend} inputRef={inputRef} allowEmpty />);
  expect(inputRef.current).not.toBeRequired();
  fireEvent.keyDown(inputRef.current!, { key: "Enter" });
  await vi.waitFor(() => expect(onSend).toHaveBeenCalledWith(""));
});

it("passes refs, element types, and layout options", () => {
  const section = createRef<HTMLElement>();
  const heading = createRef<HTMLHeadingElement>();
  const { container } = render(
    <Section ref={section}>
      <Heading ref={heading}>Title</Heading>
      <Stack as="ul">
        <li>One</li>
      </Stack>
      <ChatThread label="Chat" messages={[{ id: "m1", author: "Mira", text: "Hi" }]} />
      <Meter label="Disk" value={5} low={20} high={80} showThresholds={false} />
      <Select className="narrow" aria-label="Zone" options={[]} />
      <Slider label="Opacity" layout="inline" />
      <Tabs items={[{ id: "a", label: "A", content: "Text" }]} scrollable />
      <CodeBlock code="one" />
    </Section>,
  );
  expect(section.current?.tagName).toBe("SECTION");
  expect(heading.current?.tagName).toBe("H2");
  expect(container.querySelector("ul.cf-stack > li")).not.toBeNull();
  expect(container.querySelector('[data-message-id="m1"]')).toHaveTextContent("Hi");
  expect(container.querySelector(".cf-meter__threshold")).toBeNull();
  expect(container.querySelector(".cf-select")).toHaveClass("narrow");
  expect(container.querySelector("select")).not.toHaveClass("narrow");
  expect(container.querySelector(".cf-slider")).toHaveAttribute("data-layout", "inline");
  expect(container.querySelector(".cf-tabs")).toHaveAttribute("data-scrollable", "true");
});
