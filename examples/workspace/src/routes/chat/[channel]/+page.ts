import { error } from "@sveltejs/kit";
import { channels } from "$lib/data/people";
import type { EntryGenerator, PageLoad } from "./$types";

export const entries: EntryGenerator = () => channels.map(({ id }) => ({ channel: id }));

export const load: PageLoad = ({ params }) => {
  const channel = channels.find(({ id }) => id === params.channel);
  if (!channel) error(404, "Channel not found");
  return { channel };
};
