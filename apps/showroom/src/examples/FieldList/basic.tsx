import { FieldList, TextField } from "@cofob/design-system-react";

export function FieldListExample() {
  return (
    <FieldList
      label="Links"
      addLabel="Add link"
      defaultValue={[
        { id: 1, name: "Blog", url: "https://example.com" },
        { id: 2, name: "Code", url: "https://example.org" },
      ]}
      createItem={() => ({ id: Date.now(), name: "", url: "" })}
      itemLabel={(_item, index) => `Link ${index + 1}`}
    >
      {(link, { update }) => (
        <>
          <TextField
            label="Name"
            value={link.name}
            onChange={(event) => update({ name: event.target.value })}
          />
          <TextField
            label="Address"
            type="url"
            value={link.url}
            onChange={(event) => update({ url: event.target.value })}
          />
        </>
      )}
    </FieldList>
  );
}
