/** A task that the test ends with `finishTask`. */
export function startTask(): Promise<number> {
  return new Promise((resolve, reject) => {
    Object.assign(window, {
      finishTask: (count: number | null) =>
        count === null ? reject(new Error("Disk full")) : resolve(count),
    });
  });
}

export const messages = {
  pending: "Saving",
  success: (count: number) => `${count} files saved`,
  error: (error: unknown) => ({ title: "Not saved", description: (error as Error).message }),
};

/** Writes what the caller of `toast.promise` gets. */
export function report(result: Promise<number>): void {
  result.then(
    (count) => (document.body.dataset.result = `resolved ${count}`),
    (error: Error) => (document.body.dataset.result = `rejected ${error.message}`),
  );
}

export const openForeign = () => document.querySelector<HTMLDialogElement>("#foreign")!.showModal();
export const countUndo = () => {
  document.body.dataset.undo = String(Number(document.body.dataset.undo ?? 0) + 1);
};
