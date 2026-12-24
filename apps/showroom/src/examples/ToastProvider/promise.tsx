import { Button, Inline, ToastProvider, ToastViewport, useToast } from "@cofob/design-system-react";

const wait = (time: number) => new Promise((resolve) => setTimeout(resolve, time));

async function publish() {
  await wait(1500);
  return { pages: 12 };
}

async function importNotes() {
  await wait(1500);
  throw new Error("The file is empty.");
}

function TaskButtons() {
  const { toast } = useToast();
  return (
    <Inline gap="sm">
      <Button
        onClick={() =>
          toast.promise(publish(), {
            pending: "Publishing the site",
            success: ({ pages }) => `${pages} pages published`,
            error: "The site was not published",
          })
        }
      >
        Publish site
      </Button>
      <Button
        variant="secondary"
        onClick={() =>
          toast.promise(importNotes(), {
            pending: "Importing notes",
            success: "Notes imported",
            error: (error) => ({ title: "Import failed", description: (error as Error).message }),
          })
        }
      >
        Import notes
      </Button>
    </Inline>
  );
}

export function ToastProviderPromiseExample() {
  return (
    <ToastProvider>
      <TaskButtons />
      <ToastViewport />
    </ToastProvider>
  );
}
