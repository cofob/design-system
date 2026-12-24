import { FieldList, TextField } from "@cofob/design-system-react";

export function FieldListErrorExample() {
  return (
    <FieldList
      label="Redirects"
      error="Correct one redirect."
      defaultValue={[
        { id: 1, from: "/old", to: "/new" },
        { id: 2, from: "news", to: "/blog" },
      ]}
      createItem={() => ({ id: Date.now(), from: "", to: "" })}
    >
      {(redirect) => (
        <>
          <TextField
            label="From"
            defaultValue={redirect.from}
            error={redirect.from === "news" ? "Start with a slash." : undefined}
          />
          <TextField label="To" defaultValue={redirect.to} />
        </>
      )}
    </FieldList>
  );
}
