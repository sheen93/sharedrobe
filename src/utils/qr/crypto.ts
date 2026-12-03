import crypto from "node:crypto";
import {
  buildHandoffDeepLink,
  extractHandoffToken,
  type HandoffTokenPayload,
} from "@/app/sharedrobe/constants";

export { buildHandoffDeepLink, extractHandoffToken };

/**
 * Returns the 256-bit AES key derived from the application secret.
 */
function getEncryptionKey(): Buffer {
  const rawSecret =
    process.env.QR_HANDOFF_SECRET ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    "sharedrobe-sprint6-qr-crypto-salt-2026-fallback";

  return crypto.createHash("sha256").update(rawSecret).digest();
}

/**
 * Encrypts a HandoffTokenPayload into a tamper-proof AES-256-GCM token string.
 * Output format: `<base64url(iv)>.<base64url(ciphertext)>.<base64url(authTag)>`
 */
export function encryptHandoffToken(payload: HandoffTokenPayload): string {
  const key = getEncryptionKey();
  const iv = crypto.randomBytes(12); // Standard 96-bit IV for AES-GCM
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);

  const jsonString = JSON.stringify(payload);
  const ciphertext = Buffer.concat([
    cipher.update(jsonString, "utf8"),
    cipher.final(),
  ]);
  const authTag = cipher.getAuthTag();

  return `${iv.toString("base64url")}.${ciphertext.toString("base64url")}.${authTag.toString("base64url")}`;
}

export type DecryptTokenResult =
  | { valid: true; payload: HandoffTokenPayload }
  | { valid: false; error: string };

/**
 * Decrypts and verifies a 24-hour QR handoff token.
 * Validates cryptographic integrity, payload schema, and 24-hour expiration timestamp.
 */
export function decryptHandoffToken(
  token: string,
  nowTimestamp: number = Date.now()
): DecryptTokenResult {
  if (typeof token !== "string" || !token.trim()) {
    return { valid: false, error: "Empty or invalid QR token string." };
  }

  const parts = token.trim().split(".");
  if (parts.length !== 3) {
    return { valid: false, error: "Malformed QR token structure." };
  }

  const [ivStr, cipherStr, tagStr] = parts;
  if (!ivStr || !cipherStr || !tagStr) {
    return { valid: false, error: "Incomplete QR token components." };
  }

  try {
    const key = getEncryptionKey();
    const iv = Buffer.from(ivStr, "base64url");
    const ciphertext = Buffer.from(cipherStr, "base64url");
    const authTag = Buffer.from(tagStr, "base64url");

    if (iv.length !== 12 || authTag.length !== 16) {
      return { valid: false, error: "Invalid cryptographic parameters in QR token." };
    }

    const decipher = crypto.createDecipheriv("aes-256-gcm", key, iv);
    decipher.setAuthTag(authTag);

    const decrypted = Buffer.concat([
      decipher.update(ciphertext),
      decipher.final(),
    ]).toString("utf8");

    const payload = JSON.parse(decrypted) as HandoffTokenPayload;

    if (!payload || typeof payload !== "object") {
      return { valid: false, error: "Decrypted payload is not a valid JSON object." };
    }

    if (
      typeof payload.requestId !== "string" ||
      typeof payload.itemId !== "string" ||
      typeof payload.exp !== "number" ||
      typeof payload.iat !== "number"
    ) {
      return { valid: false, error: "Decrypted token contains invalid or missing claims." };
    }

    // Verify 24-hour expiration constraint
    if (nowTimestamp > payload.exp) {
      return {
        valid: false,
        error: "Handoff QR code has expired (24-hour limit exceeded). Please ask the lender to generate a fresh QR code.",
      };
    }

    return { valid: true, payload };
  } catch {
    return {
      valid: false,
      error: "Invalid or tampered QR handoff token. Cryptographic signature check failed.",
    };
  }
}
