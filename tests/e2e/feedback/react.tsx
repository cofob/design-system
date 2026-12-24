import { useEffect } from "react";
import { createRoot } from "react-dom/client";
import { Dialog, ToastProvider, ToastViewport, useToast } from "@cofob/design-system-react";
import { countUndo, messages, openForeign, report, startTask } from "./task";

function Buttons() {
  const { toast } = useToast();
  const notify = () =>
    toast({ title: "Note archived", duration: 0, action: { label: "Undo", onClick: countUndo } });
  useEffect(() => {
    document.querySelector<HTMLElement>("#app")!.dataset.ready = "true";
  }, []);
  return (
    <>
      <button onClick={() => report(toast.promise(startTask(), messages))}>Save</button>
      <button onClick={notify}>Notify</button>
      <button onClick={openForeign}>Open Foreign</button>
      <Dialog title="Settings" closeLabel="Close Settings" trigger="Open Settings">
        <button onClick={notify}>Notify here</button>
        <Dialog title="Confirm" closeLabel="Close Confirm" trigger="Open Confirm" />
      </Dialog>
    </>
  );
}

createRoot(document.querySelector("#app")!).render(
  <ToastProvider>
    <Buttons />
    <ToastViewport />
  </ToastProvider>,
);
