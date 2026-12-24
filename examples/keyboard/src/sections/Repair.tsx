import {
  Badge,
  Button,
  EmptyState,
  Pagination,
  SearchField,
  Section,
  Stack,
  Table,
  TableEmpty,
  useToast,
} from "@cofob/design-system-react";
import { useState } from "react";
import { formatPrice } from "../config/price";
import { spareParts, type SparePart } from "../order/spareParts";
import type { Basket } from "../order/useBasket";

const PAGE_SIZE = 8;

function getStock({ stock }: SparePart) {
  if (stock === 0) return { tone: "danger", label: "None, 3 weeks" } as const;
  if (stock < 10) return { tone: "warning", label: `${stock} left` } as const;
  return { tone: "success", label: "In stock" } as const;
}

export function Repair({ basket }: { basket: Basket }) {
  const { toast } = useToast();
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const words = query.toLowerCase().split(/\s+/);
  const found = spareParts.filter(({ name, fits }) =>
    words.every((word) => `${name} ${fits}`.toLowerCase().includes(word)),
  );
  const pages = Math.max(1, Math.ceil(found.length / PAGE_SIZE));
  const visible = found.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  function add(part: SparePart) {
    const before = basket.parts[part.id] ?? 0;
    basket.setPart(part.id, before + 1);
    toast({
      title: "Added to the order",
      description: `${part.name}, ${formatPrice(part.price)}`,
      action: { label: "Undo", onClick: () => basket.setPart(part.id, before) },
    });
  }

  return (
    <Section
      id="repair"
      title="Repair and spare parts"
      description="The warranty is five years. After that, a repair in the workshop costs €35 and the price of the parts. The drawings of the case and the plans of the circuit board are in the box and on the USB drive of the keyboard."
      layout="side-by-side"
      spacing="lg"
    >
      <Stack>
        <SearchField
          label="Search spare parts"
          value={query}
          onValueChange={(value) => {
            setQuery(value);
            setPage(1);
          }}
        />
        <Table verticalAlign="middle" label="Spare parts" minWidth="38rem">
          <thead>
            <tr>
              <th scope="col">Part</th>
              <th scope="col">Fits</th>
              <th scope="col">Stock</th>
              <th scope="col" data-numeric>
                Price
              </th>
              <th scope="col">Order</th>
            </tr>
          </thead>
          {visible.length === 0 ? (
            <TableEmpty columns={5}>
              <EmptyState
                title="No parts found"
                description={`Nothing matches “${query}”.`}
                action={
                  <Button variant="secondary" onClick={() => setQuery("")}>
                    Clear the search
                  </Button>
                }
              />
            </TableEmpty>
          ) : (
            <tbody>
              {visible.map((part) => {
                const { tone, label } = getStock(part);
                const inBasket = basket.parts[part.id] ?? 0;
                return (
                  <tr key={part.id}>
                    <th scope="row">{part.name}</th>
                    <td>{part.fits}</td>
                    <td>
                      <Badge tone={tone}>{label}</Badge>
                    </td>
                    <td data-numeric>{formatPrice(part.price)}</td>
                    <td>
                      <Button
                        variant="secondary"
                        size="sm"
                        aria-label={`Add ${part.name}, ${part.fits}`}
                        disabled={inBasket >= part.stock}
                        onClick={() => add(part)}
                      >
                        {inBasket ? `Add (${inBasket})` : "Add"}
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          )}
        </Table>
        {pages > 1 && (
          <Pagination label="Spare part pages" page={page} totalPages={pages} onPageChange={setPage} />
        )}
      </Stack>
    </Section>
  );
}
