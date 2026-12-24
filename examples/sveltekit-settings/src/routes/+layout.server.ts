import type { LayoutServerLoad } from "./$types";

// Each page is a directory with an index.html, so the addresses are the same on a static host.
export const trailingSlash = "always";

export const load: LayoutServerLoad = ({ locals }) => {
  const { profile, deletionAt, flash } = locals.account.read();
  if (flash) locals.account.update((account) => delete account.flash);
  return { name: profile.name, email: profile.email, deletionAt, flash };
};
