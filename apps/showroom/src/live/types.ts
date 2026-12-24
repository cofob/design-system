export type LiveFramework = "native" | "react" | "svelte";

export interface LiveError {
  message: string;
  line?: number;
}

/** Runs the code of one example. The preview is in the page or in a frame. */
export interface LiveHost {
  /** Loads the compiler and the modules that the code imports. */
  preload(code: string): Promise<void>;
  /**
   * Replaces the preview. After an error the old preview stays. Returns `undefined` when a newer run replaced
   * this one. `onError` gets errors that come later, for example from an event handler.
   */
  run(code: string, onError: (error: LiveError) => void): Promise<LiveError | null | undefined>;
}
