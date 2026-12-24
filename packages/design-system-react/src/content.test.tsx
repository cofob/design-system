import { fireEvent, render, screen } from "@testing-library/react";
import { createRef } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { Avatar, Disclosure, IconButton, Lightbox, List } from "./index.js";

describe("List", () => {
  it("makes the title the only link of a row and keeps actions outside it", () => {
    const ref = createRef<HTMLUListElement>();
    render(
      <List
        ref={ref}
        className="custom"
        variant="bordered"
        items={[
          { id: "a", title: "A", href: "/a/", description: "Text", trailing: <button>Remove</button> },
          { id: "b", title: "B", trailing: 0 },
        ]}
      />,
    );
    expect(ref.current).toHaveClass("cf-list", "custom");
    expect(ref.current).toHaveAttribute("data-variant", "bordered");
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
    expect(screen.getByRole("link", { name: "A" })).not.toContainElement(screen.getByRole("button"));
    expect(screen.getAllByRole("listitem")[1]).toHaveTextContent("B0");
  });
});

describe("Disclosure", () => {
  it("keeps its own state", () => {
    const onOpenChange = vi.fn();
    const ref = createRef<HTMLDetailsElement>();
    render(
      <Disclosure ref={ref} heading="More" defaultOpen onOpenChange={onOpenChange}>
        Text
      </Disclosure>,
    );
    expect(ref.current?.open).toBe(true);
    fireEvent.click(screen.getByText("More"));
    expect(ref.current?.open).toBe(false);
    expect(onOpenChange.mock.calls).toEqual([[false]]);
  });

  it("follows the browser, and a controlled parent can refuse", () => {
    const onOpenChange = vi.fn();
    const ref = createRef<HTMLDetailsElement>();
    render(<Disclosure ref={ref} heading="More" open={false} onOpenChange={onOpenChange} />);
    fireEvent.click(screen.getByText("More"));
    expect(ref.current?.open).toBe(false);
    ref.current!.open = true;
    fireEvent(ref.current!, new Event("toggle"));
    expect(onOpenChange.mock.calls).toEqual([[true], [true]]);
    expect(ref.current?.open).toBe(false);
  });
});

describe("Lightbox", () => {
  const photos = (
    <>
      <a href="/1.jpg">
        <img src="/1-small.jpg" alt="One" />
      </a>
      <a href="/2.jpg">
        <img src="/2-small.jpg" alt="Two" />
      </a>
    </>
  );
  const dialog = () => document.querySelector(".cf-lightbox__dialog");

  it("renders plain links on the server", () => {
    const html = renderToStaticMarkup(<Lightbox>{photos}</Lightbox>);
    expect(html).toContain('<a href="/1.jpg">');
    expect(html).not.toContain("<dialog");
  });

  it("opens from a link and cleans up", () => {
    const onIndexChange = vi.fn();
    const { unmount } = render(<Lightbox onIndexChange={onIndexChange}>{photos}</Lightbox>);
    fireEvent.click(screen.getByRole("link", { name: "Two" }));
    expect(onIndexChange).toHaveBeenCalledWith(1);
    expect(dialog()).toHaveAttribute("open");
    unmount();
    expect(dialog()).toBeNull();
  });

  it("follows a controlled index", () => {
    const { rerender } = render(<Lightbox index={0}>{photos}</Lightbox>);
    expect(dialog()).toHaveTextContent("1 / 2");
    fireEvent.keyDown(dialog()!, { key: "ArrowRight" });
    expect(dialog()).toHaveTextContent("1 / 2");
    rerender(<Lightbox index={null}>{photos}</Lightbox>);
    expect(dialog()).not.toHaveAttribute("open");
  });
});

describe("badge", () => {
  it("adds the count or the dot to the accessible name", () => {
    render(
      <>
        <IconButton label="Inbox" badge={120} />
        <IconButton label="Sent" badge={0} />
        <Avatar name="Ada" badge badgeLabel="online" />
        <Avatar name="Alan" alt="" badge={2} />
        <Avatar name="Fox" image={{ src: "/fox.webp", alt: "Fox" }} badge={4} />
      </>,
    );
    expect(screen.getByRole("button", { name: "Inbox, 99+" })).toHaveAttribute("data-badge", "99+");
    expect(screen.getByRole("button", { name: "Sent" })).not.toHaveAttribute("data-badge");
    expect(screen.getByRole("img", { name: "Ada, online" })).toHaveAttribute("data-badge", "");
    expect(screen.getByRole("img", { name: "2" })).not.toHaveAttribute("aria-hidden");
    expect(screen.getByRole("img", { name: "Fox, 4" })).toHaveAttribute("src", "/fox.webp");
  });
});
