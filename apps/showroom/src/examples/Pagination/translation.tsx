import { Pagination } from "@cofob/design-system-react";

export function PaginationTranslationExample() {
  return (
    <Pagination
      label="Seiten"
      previousLabel="Zurück"
      nextLabel="Weiter"
      pageLabel="Seite"
      page={2}
      totalPages={3}
      getHref={(page) => `/de/?seite=${page}`}
    />
  );
}
