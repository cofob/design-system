import { Button, FileUpload, Stack } from "@cofob/design-system-react";

export function FileUploadFormExample() {
  return (
    <form onSubmit={(event) => event.preventDefault()}>
      <Stack>
        <FileUpload label="Data" name="data" accept=".csv" prompt="Choose a CSV file" required />
        <Button type="submit">Import</Button>
      </Stack>
    </form>
  );
}
