import { Pagination } from "@cofob/design-system-react";

export function PaginationExample() {
  return <Pagination label="Blog pages" page={2} totalPages={3} getHref={(page) => `/blog/?page=${page}`} />;
}
