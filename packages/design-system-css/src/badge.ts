/** Text of a count or a dot on an avatar or icon button. Null shows nothing, and an empty string shows a dot. */
export function getBadgeText(badge: number | boolean | undefined): string | null {
  if (badge === true) return "";
  if (typeof badge !== "number" || !(badge > 0)) return null;
  return badge > 99 ? "99+" : String(badge);
}

/** Adds the badge to an accessible name, for example `Notifications, 3`. */
export function getBadgeName(name: string, badge: number | boolean | undefined, badgeLabel?: string): string {
  const text = getBadgeText(badge);
  if (text === null) return name;
  return [name, badgeLabel ?? (text || "new")].filter(Boolean).join(", ");
}
