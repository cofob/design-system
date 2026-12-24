import { readList, readText, type Errors } from "./form-data";

export interface ProfileLink {
  label: string;
  url: string;
}

export interface Profile {
  name: string;
  email: string;
  /** Data URL. */
  photo?: string;
  bio: string;
  birthDate: string;
  timeZone: string;
  languages: string[];
  links: ProfileLink[];
}

export const profileLimits = { bio: 160, languages: 5, links: 6, photoBytes: 400_000 };
const photoTypes = ["image/png", "image/jpeg", "image/webp"];

export const defaultProfile: Profile = {
  name: "Mira Lindqvist",
  email: "mira@example.com",
  bio: "Maps of small harbors and the software that draws them.",
  birthDate: "1991-04-17",
  timeZone: "Europe/Stockholm",
  languages: ["Swedish", "English", "German"],
  links: [
    { label: "Harbor maps", url: "https://maps.example.com/mira" },
    { label: "Notes", url: "https://mira.example.com/notes" },
  ],
};

export const timeZones = ["UTC", ...Intl.supportedValuesOf("timeZone").filter((zone) => zone !== "UTC")];

export type ProfileValues = Omit<Profile, "email" | "photo">;

export function parseProfile(data: FormData): ProfileValues {
  const links: ProfileLink[] = [];
  for (let index = 0; data.has(`links.${index}.url`); index += 1) {
    const link = { label: readText(data, `links.${index}.label`), url: readText(data, `links.${index}.url`) };
    // An empty row removes the link.
    if (link.label || link.url) links.push(link);
  }
  // Without JavaScript the languages are one text with commas.
  const languages = readList(data, "languages").flatMap((value) => value.split(","));
  return {
    name: readText(data, "name"),
    bio: readText(data, "bio"),
    birthDate: readText(data, "birthDate"),
    timeZone: readText(data, "timeZone"),
    languages: [...new Set(languages.map((value) => value.trim()).filter(Boolean))],
    links,
  };
}

export function validateProfile(values: ProfileValues, photo: File | undefined): Errors {
  const errors: Errors = {};
  if (!values.name) errors.name = "Enter your name.";
  if (photo && !photoTypes.includes(photo.type)) errors.photo = "Use a PNG, JPEG, or WebP image.";
  else if (photo && photo.size > profileLimits.photoBytes) errors.photo = "Use an image under 400 kB.";
  if (values.bio.length > profileLimits.bio)
    errors.bio = `Use ${profileLimits.bio} characters or fewer. You used ${values.bio.length}.`;
  if (values.birthDate && !(Date.parse(values.birthDate) < Date.now()))
    errors.birthDate = "Enter a date in the past.";
  if (!timeZones.includes(values.timeZone)) errors.timeZone = "Select a time zone from the list.";
  if (values.languages.length > profileLimits.languages)
    errors.languages = `Enter up to ${profileLimits.languages} languages.`;
  values.links.forEach((link, index) => {
    if (!link.label) errors[`links.${index}.label`] = "Enter a name for the link.";
    if (!URL.canParse(link.url) || !/^https?:$/.test(new URL(link.url).protocol))
      errors[`links.${index}.url`] = "Enter an address that starts with https://.";
  });
  if (values.links.length > profileLimits.links)
    errors[`links.${profileLimits.links}.url`] = `Enter up to ${profileLimits.links} links.`;
  return errors;
}

export function readPhoto(data: FormData): File | undefined {
  const photo = data.get("photo");
  return photo instanceof File && photo.size > 0 ? photo : undefined;
}

export async function toDataUrl(photo: File): Promise<string> {
  const bytes = new Uint8Array(await photo.arrayBuffer());
  return `data:${photo.type};base64,${btoa(Array.from(bytes, (byte) => String.fromCharCode(byte)).join(""))}`;
}
