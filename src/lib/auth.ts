import { slugify } from "@/lib/slug";
import { Participant } from "@/types";

export const SESSION_COOKIE_NAME = "fitness_session";
export const DEFAULT_PARTICIPANT_PASSWORD = "123456";
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 30; // 30 days
export const DEFAULT_ADMIN_LOGINS = ["juan"];

const SESSION_SECRET =
  process.env.AUTH_SECRET?.trim() || "fitness-challenge-default-secret-change-me";

const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();

export interface AuthSession {
  participantId: string;
  participantName: string;
  participantSlug: string;
  login: string;
  isAdmin: boolean;
  issuedAt: number;
  expiresAt: number;
}

function toBase64(bytes: Uint8Array): string {
  let binary = "";

  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte);
  });

  return btoa(binary);
}

function fromBase64(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);

  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }

  return bytes;
}

function toBase64Url(bytes: Uint8Array): string {
  return toBase64(bytes).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function fromBase64Url(base64Url: string): Uint8Array {
  const normalized = base64Url.replace(/-/g, "+").replace(/_/g, "/");
  const padded = normalized + "=".repeat((4 - (normalized.length % 4)) % 4);
  return fromBase64(padded);
}

async function getSigningKey() {
  return crypto.subtle.importKey(
    "raw",
    textEncoder.encode(SESSION_SECRET),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"],
  );
}

async function sign(payload: string): Promise<string> {
  const key = await getSigningKey();
  const signature = await crypto.subtle.sign("HMAC", key, textEncoder.encode(payload));
  return toBase64Url(new Uint8Array(signature));
}

export async function createSessionToken(session: AuthSession): Promise<string> {
  const payload = toBase64Url(textEncoder.encode(JSON.stringify(session)));
  const signature = await sign(payload);
  return `${payload}.${signature}`;
}

export async function verifySessionToken(token: string): Promise<AuthSession | null> {
  const [payload, signature] = token.split(".");

  if (!payload || !signature) {
    return null;
  }

  try {
    const key = await getSigningKey();
    const signatureBytes = fromBase64Url(signature);
    const valid = await crypto.subtle.verify(
      "HMAC",
      key,
      signatureBytes.buffer as ArrayBuffer,
      textEncoder.encode(payload),
    );

    if (!valid) {
      return null;
    }

    const parsed = JSON.parse(textDecoder.decode(fromBase64Url(payload))) as Partial<AuthSession>;

    if (
      !parsed.participantId ||
      !parsed.participantName ||
      !parsed.participantSlug ||
      !parsed.login ||
      typeof parsed.issuedAt !== "number" ||
      typeof parsed.expiresAt !== "number"
    ) {
      return null;
    }

    if (parsed.expiresAt < Date.now()) {
      return null;
    }

    return {
      ...parsed,
      isAdmin: Boolean(parsed.isAdmin),
    } as AuthSession;
  } catch {
    return null;
  }
}

export function normalizeLogin(rawLogin: string): string {
  const normalized = slugify(rawLogin || "");
  return normalized.split("-")[0] ?? "";
}

export function buildLoginFromParticipantName(name: string): string {
  return normalizeLogin(name);
}

export function findParticipantByLogin(
  participants: Participant[],
  login: string,
): Participant | null {
  const normalized = normalizeLogin(login);

  if (!normalized) {
    return null;
  }

  return (
    participants.find(
      (participant) => buildLoginFromParticipantName(participant.name) === normalized,
    ) ?? null
  );
}

export function getAdminLogins(): string[] {
  const fromEnv =
    process.env.ADMIN_LOGINS
      ?.split(",")
      .map((item) => normalizeLogin(item))
      .filter(Boolean) ?? [];

  if (fromEnv.length > 0) {
    return fromEnv;
  }

  return DEFAULT_ADMIN_LOGINS;
}

export function isAdminLogin(login: string): boolean {
  const normalized = normalizeLogin(login);
  return getAdminLogins().includes(normalized);
}
