import { mount } from "svelte";
import App from "./App.svelte";

mount(App, { target: document.querySelector("#app")! });
document.querySelector<HTMLElement>("#app")!.dataset.ready = "true";
