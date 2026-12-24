import { afterEach, describe, expect, it, vi } from "vitest";
import { createSplitterController, getSplitterLayout, initDesignSystem } from "../src/index.js";

afterEach(() => {
  document.body.innerHTML = "";
  vi.restoreAllMocks();
});

const line = () => document.querySelector<HTMLElement>(".cf-splitter__line")!;
const press = (key: string) =>
  line().dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));

/** A splitter of 601px with one line. jsdom has no layout, so the sizes come from the styles. */
function show(style = "--cf-splitter-size: 200px; --cf-splitter-min: 100px; --cf-splitter-max: 400px") {
  document.body.innerHTML = `<div class="cf-splitter" data-orientation="horizontal" data-cf-splitter>
    <div class="cf-splitter__pane" id="files" style="${style}"></div>
    <div class="cf-splitter__line" aria-label="Files"></div>
    <div class="cf-splitter__pane" id="text"></div>
  </div>`;
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
    const text = document.querySelector<HTMLElement>("#files")!.style.getPropertyValue("--cf-splitter-size");
    const files = text.endsWith("%") ? (Number.parseFloat(text) / 100) * 601 : Number.parseFloat(text);
    const width = this.id === "files" ? files : this.id === "text" ? 600 - files : 601;
    return { width, height: 100 } as DOMRect;
  });
  return document.querySelector<HTMLElement>(".cf-splitter")!;
}

describe("getSplitterLayout", () => {
  it("gives the remaining space to the last pane without a size", () => {
    const layout = getSplitterLayout([
      { id: "a", size: 200 },
      { id: "b" },
      { id: "c", size: "30%", max: "50%" },
    ]);
    expect(layout.map((pane) => pane.style["--cf-splitter-size"])).toEqual(["200px", undefined, "30%"]);
    expect(layout[1]!.line).toBeNull();
    expect(layout[2]!.line).toEqual({ "aria-valuenow": 30, "aria-valuemin": 0, "aria-valuemax": 50 });
  });

  it("gives equal shares if no pane has a size", () => {
    expect(getSplitterLayout([{ id: "a" }, { id: "b" }])[0]!.style["--cf-splitter-size"]).toBe("50%");
  });

  it("keeps a part of the minimum when the container is smaller than all minimums", () => {
    const layout = getSplitterLayout([
      { id: "a", size: 200, min: 100 },
      { id: "b", min: 300 },
    ]);
    expect(layout.map((pane) => pane.style["--cf-splitter-min"])).toEqual([
      "min(100px, (100% - 1px) * 0.25)",
      "min(300px, (100% - 1px) * 0.75)",
    ]);
  });
});

describe("createSplitterController", () => {
  it("adds the role and the values, and restores the markup", () => {
    const html = show().outerHTML;
    const controller = initDesignSystem();
    expect(line().getAttribute("role")).toBe("separator");
    expect(line().tabIndex).toBe(0);
    expect(line().getAttribute("aria-orientation")).toBe("vertical");
    expect(line().getAttribute("aria-controls")).toBe("files");
    expect(line().getAttribute("aria-valuenow")).toBe("200");
    expect(line().getAttribute("aria-valuemin")).toBe("100");
    expect(line().getAttribute("aria-valuemax")).toBe("400");
    controller.destroy();
    expect(document.querySelector(".cf-splitter")!.outerHTML).toBe(html);
  });

  it("changes the size with the keyboard and reports each press", () => {
    const onValueChange = vi.fn();
    const onValueCommit = vi.fn();
    const controller = createSplitterController(show(), { onValueChange, onValueCommit });
    press("ArrowRight");
    expect(controller.getValue()).toEqual({ files: 216 });
    press("Home");
    expect(controller.getValue()).toEqual({ files: 100 });
    press("ArrowLeft");
    press("End");
    expect(controller.getValue()).toEqual({ files: 400 });
    expect(line().getAttribute("aria-valuenow")).toBe("400");
    expect(onValueChange).toHaveBeenCalledTimes(3);
    expect(onValueCommit).toHaveBeenLastCalledWith({ files: 400 });
    press("Enter");
    expect(controller.getValue()).toEqual({});
    expect(document.querySelector<HTMLElement>("#files")!.style.getPropertyValue("--cf-splitter-size")).toBe(
      "200px",
    );
  });

  it("commits a drag one time, and Escape puts the size back", () => {
    const onValueCommit = vi.fn();
    const controller = createSplitterController(show("--cf-splitter-size: 50%"), { onValueCommit });
    const send = (type: string, clientX: number) =>
      line().dispatchEvent(new MouseEvent(type, { bubbles: true, clientX }));
    send("pointerdown", 300);
    send("pointermove", 260);
    send("pointermove", 239.9);
    expect(controller.getValue()).toEqual({ files: "40%" });
    expect(onValueCommit).not.toHaveBeenCalled();
    send("pointerup", 240);
    expect(onValueCommit).toHaveBeenCalledTimes(1);
    expect(onValueCommit).toHaveBeenCalledWith({ files: "40%" });
    send("pointerdown", 240);
    send("pointermove", 300);
    press("Escape");
    send("pointerup", 300);
    expect(controller.getValue()).toEqual({ files: "40%" });
    expect(onValueCommit).toHaveBeenCalledTimes(1);
  });
});
