import { useState } from "react";
import { Reactions } from "@cofob/design-system-react";

export function ReactionsBasicExample() {
  const [items, setItems] = useState([
    {
      id: "thumbs-up",
      label: "Thumbs up",
      icon: "👍",
      count: 3,
      selected: true,
      title: "Ada, Noor, and you",
    },
    { id: "party", label: "Party", icon: "🎉", count: 1, selected: false, title: "Ada" },
  ]);
  return (
    <Reactions
      items={items}
      onToggle={(id) =>
        setItems(
          items.map((item) =>
            item.id === id
              ? { ...item, selected: !item.selected, count: item.count + (item.selected ? -1 : 1) }
              : item,
          ),
        )
      }
    />
  );
}
