import { Button, Dialog, List } from "@cofob/design-system-react";
import { examples } from "../scene/examples";
import { openScene } from "../store/actions";
import { setState, useEditor } from "../store/store";
import { frameObjects } from "../viewport/controller";

export function ExamplesDialog() {
  const open = useEditor((state) => state.dialog === "examples");
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => setState({ dialog: next ? "examples" : null })}
      title="Open example"
      description="The example replaces the scene. Undo brings the scene back."
    >
      <List
        variant="divided"
        items={examples.map(({ id, name, description, build }) => ({
          id,
          title: name,
          description,
          trailing: (
            <Button
              size="sm"
              variant="secondary"
              aria-label={`Open ${name}`}
              onClick={() => {
                const scene = build();
                openScene(scene);
                frameObjects(
                  scene.objects.filter(({ locked }) => !locked).map((object) => object.id),
                  true,
                );
                setState({ dialog: null });
              }}
            >
              Open
            </Button>
          ),
        }))}
      />
    </Dialog>
  );
}
