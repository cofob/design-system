import type { CSSProperties } from "react";
import { Grid, ResponsiveImage } from "@cofob/design-system-react";

const image = {
  src: "https://sticks.cfb.wtf/ph-silver/084.647a049ccbc2.webp",
  alt: "A fox",
  width: 192,
  height: 192,
};

export function ResponsiveImageFitExample() {
  return (
    <Grid columns={2}>
      <ResponsiveImage image={image} aspectRatio="16 / 9" caption="Cover" />
      <ResponsiveImage
        image={image}
        aspectRatio="16 / 9"
        style={{ "--cf-image-fit": "contain" } as CSSProperties}
        caption="Contain"
      />
    </Grid>
  );
}
