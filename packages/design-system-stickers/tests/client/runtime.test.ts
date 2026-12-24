import { flushSync, mount } from "svelte";
import { expect, it } from "vitest";

import animations from "../../src/generated/catalogs/animated-chris.json" with { type: "json" };
import images from "../../src/generated/catalogs/ph-silver.json" with { type: "json" };
import type { AnimatedStickerAsset, StaticStickerAsset } from "../../src/types.js";
import Fixture from "./Fixture.svelte";

it("updates the props of a generated component, also the ones that a spread adds later", () => {
  mount(Fixture, {
    target: document.body,
    props: {
      image: images.stickers[0] as StaticStickerAsset,
      animation: animations.stickers[0] as AnimatedStickerAsset,
    },
  });
  const image = document.querySelector("img")!;
  const animation = document.querySelector("[role=img]")!;
  expect(image.alt).toBe("one");
  document.querySelector("button")!.click();
  flushSync();
  expect(image.alt).toBe("two");
  expect(image.closest(".cf-sticker")!.getAttribute("data-late")).toBe("yes");
  expect(animation.getAttribute("aria-label")).toBe("two");
});
