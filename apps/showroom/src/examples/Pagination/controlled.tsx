import { useState } from "react";
import { Pagination, Stack, Text } from "@cofob/design-system-react";

export function PaginationControlledExample() {
  const [page, setPage] = useState(1);
  return (
    <Stack gap="sm" align="center">
      <Text>Page {page} of 3</Text>
      <Pagination label="Search results" page={page} totalPages={3} onPageChange={setPage} />
    </Stack>
  );
}
