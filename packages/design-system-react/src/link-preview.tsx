import { forwardRef } from "react";
import type { AnchorHTMLAttributes } from "react";
import type { DensityProps, ImageSource } from "./types.js";
import { cx } from "./utils.js";

export interface LinkPreviewProps
  extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "title" | "children">, DensityProps {
  href: string;
  title: string;
  description?: string;
  /** Name of the site. */
  site?: string;
  image?: ImageSource;
  /** Opens the page in a new tab. */
  external?: boolean;
}

/** Title, text, and picture of a linked page. */
export const LinkPreview = forwardRef<HTMLAnchorElement, LinkPreviewProps>(function LinkPreview(
  { title, description, site, image, external = false, density, className, ...props },
  ref,
) {
  return (
    <a
      target={external ? "_blank" : undefined}
      rel={external ? "noopener noreferrer" : undefined}
      {...props}
      ref={ref}
      className={cx("cf-link-preview", className)}
      data-density={density}
    >
      {image ? (
        <img
          className="cf-link-preview__image"
          src={image.src}
          alt=""
          width={image.width}
          height={image.height}
          srcSet={image.srcSet ?? image.srcset}
          sizes={image.sizes}
          loading="lazy"
          decoding="async"
        />
      ) : null}
      <span className="cf-link-preview__content">
        <span className="cf-link-preview__title">{title}</span>{" "}
        {description ? <span className="cf-link-preview__description">{description}</span> : null}{" "}
        {site ? <span className="cf-link-preview__site">{site}</span> : null}
      </span>
    </a>
  );
});
