/** The browser shows these rules while the user types. The server checks them again. */
export interface PasswordRule {
  label: string;
  met: boolean;
}

const commonParts = ["password", "qwerty", "123456", "letmein", "welcome"];

export function checkPassword(password: string, name: string): PasswordRule[] {
  const lower = password.toLowerCase();
  const nameParts = name
    .toLowerCase()
    .split(/\s+/)
    .filter((part) => part.length > 2);
  return [
    { label: "At least 12 characters", met: password.length >= 12 },
    {
      label: "Does not contain your name",
      met: password !== "" && !nameParts.some((part) => lower.includes(part)),
    },
    {
      label: "Does not contain a common password",
      met: password !== "" && !commonParts.some((part) => lower.includes(part)),
    },
  ];
}

const levels = ["Empty", "Weak", "Fair", "Good", "Strong"];

/** An estimate from the length and the number of different characters: 0 to 4. */
export function ratePassword(password: string, name: string) {
  const bits = password.length === 0 ? 0 : new Set(password).size * Math.log2(password.length + 1);
  const rated = bits === 0 ? 0 : bits < 25 ? 1 : bits < 40 ? 2 : bits < 55 ? 3 : 4;
  const value = checkPassword(password, name).every((rule) => rule.met) ? rated : Math.min(rated, 1);
  return { value, label: levels[value]! };
}
