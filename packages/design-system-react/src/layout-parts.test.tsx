import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { ActionBar, AppShell, Footer, PageLinks, Prose, Section, Split } from "./index.js";

it("PageLinks names its links with the label and the title, and is empty without links", () => {
  const { container, rerender } = render(
    <PageLinks previous={{ href: "/a", title: "A" }} next={{ href: "/b", title: "B", label: "Older" }} />,
  );
  expect(screen.getByRole("navigation", { name: "Previous and next page" })).toBeVisible();
  const links = screen.getAllByRole("link");
  expect(links.map((link) => [link.textContent, link.getAttribute("rel")])).toEqual([
    ["PreviousA", "prev"],
    ["OlderB", "next"],
  ]);
  rerender(<PageLinks />);
  expect(container).toBeEmptyDOMElement();
});

it("Section renders its header, and wraps the content only side by side", () => {
  const { container, rerender } = render(<Section title="Rules">Text</Section>);
  expect(screen.getByRole("heading", { level: 2, name: "Rules" })).toHaveAttribute("data-size", "xl");
  expect(container.querySelector("section")).not.toHaveAttribute("title");
  expect(container.querySelector(".cf-section__content")).toBeNull();
  rerender(
    <Section title="Rules" titleSize="md" layout="side-by-side">
      Text
    </Section>,
  );
  expect(container.querySelector(".cf-section__content")).toHaveTextContent("Text");
  rerender(<Section>Text</Section>);
  expect(container.querySelector("header")).toBeNull();
});

it("Section takes its name from the title, unless it has another name", () => {
  const { container, rerender } = render(<Section title="Rules" />);
  expect(screen.getByRole("region", { name: "Rules" })).toBeVisible();
  rerender(<Section title="Rules" aria-label="Rules of the house" />);
  expect(screen.getByRole("region", { name: "Rules of the house" })).toBeVisible();
  rerender(<Section title="Rules" aria-labelledby="other" />);
  expect(container.querySelector("section")).toHaveAttribute("aria-labelledby", "other");
  rerender(<Section>Text</Section>);
  expect(container.querySelector("section")).not.toHaveAttribute("aria-labelledby");
});

it("The layout parts render only the attributes that are not the default", () => {
  const { container } = render(
    <>
      <AppShell width="full" fullHeight />
      <AppShell />
      <Prose readableText />
      <Split side="S" narrowSide="hidden" />
      <ActionBar actions={<button>Save</button>} />
    </>,
  );
  const [full, plain, prose, split, bar] = Array.from(container.children);
  expect(full).toHaveAttribute("data-width", "full");
  expect(full).toHaveAttribute("data-full-height", "true");
  expect(plain!.outerHTML).toBe('<div class="cf-app-shell"></div>');
  expect(prose).toHaveAttribute("data-readable-text", "true");
  expect(split).toHaveAttribute("data-narrow-side", "hidden");
  expect(bar!.children).toHaveLength(1);
});

it("Footer without a brand has only the parts with content", () => {
  const { container, rerender } = render(<Footer brand={null} legal="© 2026" />);
  expect(container.querySelector(".cf-footer__main")).toBeNull();
  expect(container).toHaveTextContent("© 2026");
  rerender(<Footer brand={null} groups={[{ title: "Site", links: [{ href: "/", label: "Home" }] }]} />);
  expect(container.querySelector(".cf-footer__brand")).toBeNull();
  expect(screen.getByRole("link", { name: "Home" })).toBeInTheDocument();
  rerender(<Footer />);
  expect(container.querySelector("strong")).toHaveTextContent("cofob");
});
