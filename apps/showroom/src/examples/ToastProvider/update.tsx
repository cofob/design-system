import { Button, ToastProvider, ToastViewport, useToast } from "@cofob/design-system-react";

const wait = (time: number) => new Promise((resolve) => setTimeout(resolve, time));

function UploadButton() {
  const { toast } = useToast();

  async function upload() {
    const id = toast({ title: "Uploading photos", description: "0 of 3", pending: true });
    for (const count of [1, 2, 3]) {
      await wait(600);
      toast.update(id, { description: `${count} of 3` });
    }
    toast.update(id, {
      title: "Photos uploaded",
      description: undefined,
      tone: "success",
      pending: false,
    });
  }

  return <Button onClick={upload}>Upload photos</Button>;
}

export function ToastProviderUpdateExample() {
  return (
    <ToastProvider>
      <UploadButton />
      <ToastViewport />
    </ToastProvider>
  );
}
