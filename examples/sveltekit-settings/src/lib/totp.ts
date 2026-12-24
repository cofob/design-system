/** Time-based one-time passwords, RFC 6238: SHA-1, 6 digits, 30 seconds. */
const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
const STEP_MS = 30_000;

export const createSecret = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(32)), (byte) => alphabet[byte % 32]).join("");

function decodeSecret(secret: string): Uint8Array<ArrayBuffer> {
  const bits = Array.from(secret, (letter) => alphabet.indexOf(letter).toString(2).padStart(5, "0")).join("");
  return Uint8Array.from(bits.match(/.{8}/g) ?? [], (byte) => Number.parseInt(byte, 2));
}

export async function createCode(secret: string, time = Date.now()): Promise<string> {
  const counter = new DataView(new ArrayBuffer(8));
  counter.setBigUint64(0, BigInt(Math.floor(time / STEP_MS)));
  const algorithm = { name: "HMAC", hash: "SHA-1" };
  const key = await crypto.subtle.importKey("raw", decodeSecret(secret), algorithm, false, ["sign"]);
  const signature = new DataView(await crypto.subtle.sign("HMAC", key, counter.buffer));
  const offset = signature.getUint8(19) & 15;
  const number = signature.getUint32(offset) & 0x7fffffff;
  return String(number % 1_000_000).padStart(6, "0");
}

/** Also accepts the code before and after, because clocks differ. */
export async function verifyCode(secret: string, code: string, time = Date.now()): Promise<boolean> {
  const codes = await Promise.all([-1, 0, 1].map((step) => createCode(secret, time + step * STEP_MS)));
  return codes.includes(code.replace(/\s/g, ""));
}

export const getSetupAddress = (secret: string, email: string) =>
  `otpauth://totp/Account:${encodeURIComponent(email)}?secret=${secret}&issuer=Account`;
