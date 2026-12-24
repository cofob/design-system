import { startPage } from "./page.js";
import { startSubscribeDialog } from "./subscribe.js";

startPage();

const dialog = document.querySelector("#subscribe");
if (dialog) startSubscribeDialog(dialog);
