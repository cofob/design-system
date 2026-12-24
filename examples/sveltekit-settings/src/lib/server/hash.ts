const toHex = (bytes: ArrayBuffer | Uint8Array) =>
  Array.from(new Uint8Array(bytes), (byte) => byte.toString(16).padStart(2, "0")).join("");

export const randomHex = (length: number) => toHex(crypto.getRandomValues(new Uint8Array(length)));

/** For random values such as API keys and recovery codes. Passwords need a slow hash. */
export const hashToken = async (token: string) =>
  toHex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token)));

export async function hashPassword(password: string, salt = randomHex(16)): Promise<string> {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", encoder.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt: encoder.encode(salt), iterations: 600_000 },
    key,
    256,
  );
  return `${salt}:${toHex(bits)}`;
}

export const verifyPassword = async (password: string, hash: string) =>
  (await hashPassword(password, hash.split(":")[0])) === hash;
