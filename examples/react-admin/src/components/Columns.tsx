import { Grid, Stack, useMediaQuery } from "@cofob/design-system-react";
import type { ReactNode } from "react";

interface ColumnsProps {
  children: ReactNode;
  /** Panels beside the content. Below 108rem, they are under it. */
  side: ReactNode;
}

/** The content with panels beside it. The number of columns grows with the screen. */
export function Columns({ children, side }: ColumnsProps) {
  return (
    <div className="columns">
      <Stack>{children}</Stack>
      {side && (
        <Grid columns={2} minColumnWidth="30rem" align="start">
          {side}
        </Grid>
      )}
    </div>
  );
}

/** Tells if there is room for panels beside the content. styles.css has the same width. */
export const useWideScreen = () => useMediaQuery("(width >= 108rem)");
