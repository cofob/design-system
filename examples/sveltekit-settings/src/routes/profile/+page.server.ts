import { save } from "$lib/server/account";
import { hasErrors } from "$lib/server/form-data";
import {
  parseProfile,
  profileLimits,
  readPhoto,
  timeZones,
  toDataUrl,
  validateProfile,
} from "$lib/server/profile";
import { fail } from "@sveltejs/kit";
import type { Actions, PageServerLoad } from "./$types";

export const load: PageServerLoad = ({ locals }) => ({
  profile: locals.account.read().profile,
  limits: profileLimits,
  timeZones,
  now: Date.now(),
});

export const actions: Actions = {
  default: async (event) => {
    const data = await event.request.formData();
    const values = parseProfile(data);
    const photo = readPhoto(data);
    const errors = validateProfile(values, photo);
    if (hasErrors(errors)) return fail(400, { values, errors });

    const newPhoto = photo && (await toDataUrl(photo));
    save(event, "Profile saved.", ({ profile }) => {
      Object.assign(profile, values);
      if (newPhoto) profile.photo = newPhoto;
      else if (data.has("removePhoto")) delete profile.photo;
    });
  },
};
