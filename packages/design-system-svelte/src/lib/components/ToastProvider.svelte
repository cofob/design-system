<script lang="ts">
  import { setContext, type Snippet } from "svelte";
  import { TOAST_SCOPE } from "../toast.js";
  import ToastViewport from "./ToastViewport.svelte";

  interface Props {
    children?: Snippet;
    viewport?: boolean;
    position?: "top-left" | "top-right" | "bottom-left" | "bottom-right";
  }

  let { children, viewport = true, position = "bottom-right" }: Props = $props();

  const scope = $props.id();
  setContext(TOAST_SCOPE, scope);
</script>

{@render children?.()}
{#if viewport}<ToastViewport {position} />{/if}
