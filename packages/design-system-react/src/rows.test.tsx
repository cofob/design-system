import { act, fireEvent, render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { moveBoardItems } from "@cofob/design-system-css";
import { Board, FieldList, Form, TextField } from "./index.js";
import type { BoardColumn } from "./index.js";

const create = () => ({ id: "new", name: "" });

describe("FieldList", () => {
  it("keeps a controlled value and updates one item", () => {
    const onValueChange = vi.fn();
    render(
      <FieldList
        aria-label="Guests"
        value={[
          { id: "a", name: "Ada" },
          { id: "b", name: "Bo" },
        ]}
        onValueChange={onValueChange}
        createItem={create}
        itemLabel={({ name }) => name}
      >
        {({ name }, { update }) => (
          <TextField label="Name" value={name} onChange={(event) => update({ name: event.target.value })} />
        )}
      </FieldList>,
    );
    const input = screen.getAllByLabelText<HTMLInputElement>("Name")[1]!;
    fireEvent.change(input, { target: { value: "Bob" } });
    expect(onValueChange).toHaveBeenLastCalledWith([
      { id: "a", name: "Ada" },
      { id: "b", name: "Bob" },
    ]);
    fireEvent.click(screen.getByRole("button", { name: "Remove Ada" }));
    expect(onValueChange).toHaveBeenLastCalledWith([{ id: "b", name: "Bo" }]);
    expect(screen.getAllByRole("group", { name: /Ada|Bo/ })).toHaveLength(2);
  });

  it("restores the first rows after a form reset and shows the error of the form", async () => {
    render(
      <Form data-testid="form" errors={{ guests: "Add a guest" }}>
        <FieldList label="Guests" name="guests" defaultValue={[{ id: "a", name: "Ada" }]} createItem={create}>
          {({ name }, { index }) => <TextField label="Name" name={`guest-${index}`} defaultValue={name} />}
        </FieldList>
      </Form>,
    );
    expect(screen.getByRole("alert").textContent).toBe("Add a guest");
    fireEvent.click(screen.getByRole("button", { name: "Remove Row 1" }));
    expect(screen.queryByLabelText("Name")).toBeNull();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Add" }));
    await act(async () => {
      screen.getByTestId<HTMLFormElement>("form").reset();
      await new Promise((resolve) => setTimeout(resolve));
    });
    expect(screen.getByLabelText<HTMLInputElement>("Name").value).toBe("Ada");
  });

  it("renders a spare row for a page without JavaScript", () => {
    const list = (max: number) => (
      <FieldList label="Guests" spareRow max={max} createItem={create}>
        {(_guest, { index }) => <input aria-label="Name" name={`guest-${index}`} />}
      </FieldList>
    );
    expect(renderToString(list(1))).toContain('name="guest-0"');
    expect(renderToString(list(0))).not.toContain('name="guest-0"');
  });
});

describe("Board", () => {
  const initial: BoardColumn[] = [
    { id: "a", label: "Open", items: [{ id: "1", label: "Tent" }] },
    { id: "b", label: "Done", items: [] },
  ];

  it("announces a move after the columns changed, and gives the focus back", () => {
    function Example({ accept }: { accept: boolean }) {
      const [columns, setColumns] = useState(initial);
      return (
        <Board columns={columns} onMove={(move) => accept && setColumns(moveBoardItems(columns, move))}>
          {({ label }) => label}
        </Board>
      );
    }
    const { container, rerender } = render(<Example accept={false} />);
    const status = container.querySelector("[aria-live]")!;
    const button = () => screen.getByRole("button", { name: "Move Tent" });
    act(() => button().focus());
    fireEvent.keyDown(button(), { key: "ArrowRight", altKey: true });
    expect(status.textContent).toBe("");
    rerender(<Example accept />);
    fireEvent.keyDown(button(), { key: "ArrowRight", altKey: true });
    expect(status.textContent).toBe("Tent: Done, 1 of 1");
    expect(document.activeElement).toBe(button());
  });

  it("has no buttons without onMove", () => {
    render(<Board columns={initial}>{({ label }) => label}</Board>);
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.getByRole("list", { name: "Open" }).querySelector("[draggable]")).toBeNull();
  });
});
