import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { DescriptionList, LineChart, Swatch } from "./index.js";

const series = [{ label: "Visits", points: [10, 20, 30].map((y, x) => ({ x, y })) }];

describe("LineChart", () => {
  it("draws on the server", () => {
    const html = renderToString(<LineChart label="Visits by week" series={series} />);
    expect(html).toContain("cf-line-chart__line");
    expect(html).toContain('aria-valuetext="2: Visits 30"');
  });

  it("reports the cursor and shows its values", () => {
    const onCursorChange = vi.fn();
    render(
      <LineChart label="Visits by week" series={series} onCursorChange={onCursorChange} density="dense" />,
    );
    const slider = screen.getByRole("slider", { name: "Visits by week" });
    fireEvent.focus(slider);
    fireEvent.input(slider, { target: { value: "1" } });
    expect(slider).toHaveAttribute("aria-valuetext", "1: Visits 20");
    fireEvent.blur(slider);
    expect(slider).toHaveAttribute("aria-valuetext", "2: Visits 30");
    expect(onCursorChange.mock.calls.flat()).toEqual([2, 1, null]);
    expect(slider.closest(".cf-line-chart")).toHaveAttribute("data-density", "dense");
  });

  it("joins two charts with one cursor and follows a controlled one", () => {
    function Charts() {
      const [cursor, setCursor] = useState<number | null>(null);
      return (
        <>
          <LineChart label="First" series={series} cursor={cursor} onCursorChange={setCursor} />
          <LineChart label="Second" series={series} cursor={cursor} />
        </>
      );
    }
    render(<Charts />);
    fireEvent.input(screen.getByRole("slider", { name: "First" }), { target: { value: "0" } });
    const second = screen.getByRole("slider", { name: "Second" });
    expect(second).toHaveValue("0");
    fireEvent.input(second, { target: { value: "1" } });
    expect(second).toHaveValue("0");
  });

  it("shows a text without points", () => {
    render(<LineChart label="Visits" series={[]} emptyLabel="No visits" />);
    expect(screen.getByText("No visits")).toBeInTheDocument();
    expect(screen.queryByRole("slider")).toBeNull();
  });
});

it("Swatch shows the colors before the name", () => {
  render(
    <Swatch colors={["#fff", "#000"]} data-testid="swatch">
      Paper
    </Swatch>,
  );
  const swatch = screen.getByTestId("swatch");
  expect(swatch).toHaveTextContent("Paper");
  expect(swatch.querySelector("[aria-hidden]")!.children).toHaveLength(2);
});

it("DescriptionList shows a detail and marks the total", () => {
  render(
    <DescriptionList
      items={[
        { term: "Keycaps", detail: "Walnut", description: "€95" },
        { term: "Total", description: "€95", total: true },
      ]}
    />,
  );
  expect(screen.getAllByRole("term")[0]).toHaveTextContent("Keycaps Walnut");
  expect(screen.getByText("Total").parentElement).toHaveAttribute("data-total", "true");
  expect(screen.getByText("Keycaps").parentElement).not.toHaveAttribute("data-total");
});
