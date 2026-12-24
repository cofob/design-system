import { Pagination } from "@cofob/design-system-react";

export function PaginationManyPagesExample() {
  return (
    <Pagination
      label="Archive pages"
      page={10}
      totalPages={20}
      siblingCount={2}
      getHref={(page) => `/archive/?page=${page}`}
    />
  );
}
